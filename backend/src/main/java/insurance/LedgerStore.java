package insurance;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.cloud.storage.Blob;
import com.google.cloud.storage.BlobId;
import com.google.cloud.storage.BlobInfo;
import com.google.cloud.storage.Storage;
import com.google.cloud.storage.StorageException;
import com.google.cloud.storage.StorageOptions;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.function.Function;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Repository;

@Repository
class LedgerStore {
    private final ObjectMapper json;
    private final Path file;
    private final Storage storage;
    private final BlobId object;
    private final byte[] seed;

    LedgerStore(ObjectMapper json, @Value("${genapp.file}") Path file,
                @Value("${genapp.bucket}") String bucket) throws IOException {
        this.json = json;
        this.file = file.toAbsolutePath();
        seed = new ClassPathResource("seed.json").getContentAsByteArray();
        storage = bucket.isBlank() ? null : StorageOptions.getDefaultInstance().getService();
        object = storage == null ? null : BlobId.of(bucket, "ledger.json");
    }

    record Change<T>(Ledger state, T result) {}
    private record Snapshot(Ledger state, long generation) {}

    Ledger read() throws IOException {
        return load().state();
    }

    private Snapshot load() throws IOException {
        if (storage == null) {
            byte[] content = Files.notExists(file) ? seed : Files.readAllBytes(file);
            return new Snapshot(json.readValue(content, Ledger.class), 0);
        }
        for (int attempt = 0; attempt < 5; attempt++) {
            Blob blob = storage.get(object);
            if (blob == null) {
                return new Snapshot(json.readValue(seed, Ledger.class), 0);
            }
            try {
                return new Snapshot(json.readValue(blob.getContent(), Ledger.class), blob.getGeneration());
            } catch (StorageException error) {
                // A replacement can retire the generation between metadata and content reads.
                if (error.getCode() != 404) {
                    throw error;
                }
            }
        }
        throw new IOException("Concurrent ledger read limit reached");
    }

    // Each attempt reads a fresh private copy. A competing Cloud Run instance can
    // win the generation race, in which case all business checks run again.
    synchronized <T> T write(Function<Ledger, Change<T>> operation) throws IOException {
        for (int attempt = 0; attempt < 5; attempt++) {
            Snapshot snapshot = load();
            Change<T> change = operation.apply(snapshot.state());
            byte[] content = json.writeValueAsBytes(change.state());
            if (storage == null) {
                Files.createDirectories(file.getParent());
                Path temp = Files.createTempFile(file.getParent(), "ledger-", ".tmp");
                try {
                    Files.write(temp, content);
                    Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
                } finally {
                    Files.deleteIfExists(temp);
                }
                return change.result();
            }
            try {
                BlobInfo info = BlobInfo.newBuilder(object).setContentType("application/json").build();
                storage.create(info, content, Storage.BlobTargetOption.generationMatch(snapshot.generation()));
                return change.result();
            } catch (StorageException conflict) {
                if (conflict.getCode() != 412) {
                    throw conflict;
                }
            }
        }
        throw new IOException("Concurrent ledger write limit reached");
    }
}
