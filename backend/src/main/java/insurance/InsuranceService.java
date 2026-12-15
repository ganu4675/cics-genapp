package insurance;

import insurance.LedgerStore.Change;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
class InsuranceService {
    private static final DateTimeFormatter VERSION = DateTimeFormatter.ofPattern("uuuu-MM-dd HH:mm:ss.SSSSSS");
    private final LedgerStore store;

    InsuranceService(LedgerStore store) {
        this.store = store;
    }

    Map<String, String> customer(long number) throws IOException {
        var record = store.read().customers().get(number);
        if (record == null) {
            throw BusinessError.missing("Customer " + number + " not found");
        }
        return record;
    }

    Map<String, String> saveCustomer(Long number, Map<String, String> input) throws IOException {
        return store.write(ledger -> {
            if (number != null && !ledger.customers().containsKey(number)) {
                throw BusinessError.missing("Customer " + number + " not found");
            }
            var record = Fields.customer(input);
            long id = number == null ? ledger.nextCustomer() : number;
            record.put("customerNumber", Long.toString(id));
            ledger.customers().put(id, record);
            return new Change<>(number == null ? ledger.advanceCustomer() : ledger, record);
        });
    }

    private static boolean matches(Map<String, String> record, String type) {
        return type.equals(record.get("policyType")) && type.equals(record.get("detailType"));
    }

    private static Map<String, String> find(Ledger ledger, String type, long owner, long number) {
        Fields.product(type);
        var record = ledger.policies().get(number);
        if (record == null || !matches(record, type) || !Long.toString(owner).equals(record.get("customerNumber"))) {
            throw BusinessError.missing("Policy " + number + " not found for customer " + owner);
        }
        return record;
    }

    Map<String, String> policy(String type, long owner, long number) throws IOException {
        return find(store.read(), type, owner, number);
    }

    List<Map<String, String>> search(String field, String value) throws IOException {
        if (!Set.of("customerNumber", "policyNumber", "zipcode").contains(field) || value.isBlank()) {
            throw BusinessError.invalid("Choose a commercial search key and enter a value");
        }
        String key = field.equals("zipcode") ? value.strip().toUpperCase(Locale.ROOT)
                : Long.toString(Fields.key(value));
        if (field.equals("zipcode") && key.length() > 8) {
            throw BusinessError.invalid("Postcode exceeds maximum length 8");
        }
        var results = store.read().policies().values().stream()
                .filter(record -> matches(record, "C") && key.equals(record.get(field))).toList();
        if (results.isEmpty()) {
            throw BusinessError.missing("No matching commercial policies");
        }
        return results;
    }

    private static String nextVersion(String previous) {
        var now = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        if (previous != null) {
            var prior = LocalDateTime.parse(previous.replace(' ', 'T'));
            if (!now.isAfter(prior)) {
                now = prior.plusNanos(1000);
            }
        }
        return now.format(VERSION);
    }

    Map<String, String> addPolicy(String type, long owner, Map<String, String> input) throws IOException {
        Fields.product(type);
        return store.write(ledger -> {
            if (!ledger.customers().containsKey(owner)) {
                throw new BusinessError(422, "70", "Customer does not exist");
            }
            var record = Fields.policy(type, input);
            long id = ledger.nextPolicy();
            record.put("customerNumber", Long.toString(owner));
            record.put("policyNumber", Long.toString(id));
            record.put("policyType", type);
            record.put("detailType", type);
            record.putIfAbsent("brokerId", "0");
            record.putIfAbsent("payment", "0");
            record.put("lastChanged", nextVersion(null));
            ledger.policies().put(id, record);
            return new Change<>(ledger.advancePolicy(), record);
        });
    }

    Map<String, String> updatePolicy(String type, long owner, long number,
                                      Map<String, String> input) throws IOException {
        if ("C".equals(type)) {
            throw BusinessError.unsupported();
        }
        if (Objects.toString(input.get("lastChanged"), "").isBlank()) {
            throw BusinessError.invalid("Inquire first to obtain lastChanged");
        }
        return store.write(ledger -> {
            var record = find(ledger, type, owner, number);
            if (!record.get("lastChanged").equals(input.get("lastChanged"))) {
                throw new BusinessError(409, "02", "Policy has been modified by another user. Inquire again.");
            }
            var changes = Fields.policy(type, input);
            changes.remove("payment");
            record.putAll(changes);
            record.put("lastChanged", nextVersion(record.get("lastChanged")));
            return new Change<>(ledger, record);
        });
    }

    void deletePolicy(String type, long owner, long number) throws IOException {
        Fields.product(type);
        store.write(ledger -> {
            if (ledger.policies().containsKey(number)) {
                find(ledger, type, owner, number);
                ledger.policies().remove(number);
            }
            return new Change<>(ledger, null);
        });
    }
}
