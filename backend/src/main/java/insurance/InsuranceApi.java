package insurance;

import com.google.cloud.storage.StorageException;
import java.io.IOException;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;

import static insurance.Fields.key;

@RestController
@RequestMapping("/api")
class InsuranceApi {
    private static final Logger LOG = LoggerFactory.getLogger(InsuranceApi.class);
    private final InsuranceService service;
    private final LedgerStore store;

    InsuranceApi(InsuranceService service, LedgerStore store) {
        this.service = service;
        this.store = store;
    }

    record Result(String returnCode, Object data) {
        Result(Object data) {
            this("00", data);
        }
    }

    @GetMapping("/health")
    Result health() throws IOException {
        var ledger = store.read();
        var anomalies = ledger.policies().values().stream()
                .filter(p -> !p.get("policyType").equals(p.get("detailType")))
                .map(p -> p.get("policyNumber")).toList();
        return new Result(Map.of("status", "UP", "inconsistentPolicies", anomalies));
    }

    @GetMapping("/customers/{customer}")
    Result customer(@PathVariable String customer) throws IOException {
        return new Result(service.customer(key(customer)));
    }

    @PostMapping("/customers")
    @ResponseStatus(HttpStatus.CREATED)
    Result create(@RequestBody Map<String, String> input) throws IOException {
        return new Result(service.saveCustomer(null, input));
    }

    @PutMapping("/customers/{customer}")
    Result edit(@PathVariable String customer, @RequestBody Map<String, String> input) throws IOException {
        return new Result(service.saveCustomer(key(customer), input));
    }

    @GetMapping("/commercial")
    Result commercial(@RequestParam(defaultValue = "") String field,
                      @RequestParam(defaultValue = "") String value) throws IOException {
        return new Result(service.search(field, value));
    }

    @GetMapping("/policies/{type}/{customer}/{policy}")
    Result policy(@PathVariable String type, @PathVariable String customer,
                  @PathVariable String policy) throws IOException {
        return new Result(service.policy(type, key(customer), key(policy)));
    }

    @PostMapping("/policies/{type}/{customer}")
    @ResponseStatus(HttpStatus.CREATED)
    Result createPolicy(@PathVariable String type, @PathVariable String customer,
                        @RequestBody Map<String, String> input) throws IOException {
        return new Result(service.addPolicy(type, key(customer), input));
    }

    @PutMapping("/policies/{type}/{customer}/{policy}")
    Result editPolicy(@PathVariable String type, @PathVariable String customer,
                      @PathVariable String policy, @RequestBody Map<String, String> input) throws IOException {
        return new Result(service.updatePolicy(type, key(customer), key(policy), input));
    }

    @DeleteMapping("/policies/{type}/{customer}/{policy}")
    Result remove(@PathVariable String type, @PathVariable String customer,
                  @PathVariable String policy) throws IOException {
        service.deletePolicy(type, key(customer), key(policy));
        return new Result(null);
    }

    @ExceptionHandler(BusinessError.class)
    ResponseEntity<?> business(BusinessError error) {
        return ResponseEntity.status(error.status)
                .body(Map.of("returnCode", error.code, "message", error.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<?> malformed() {
        return business(BusinessError.invalid("Malformed request"));
    }

    @ExceptionHandler({IOException.class, StorageException.class})
    ResponseEntity<?> persistence(Exception failure) {
        LOG.error("returnCode=90 operation=ledger exception={}", failure.getClass().getSimpleName());
        return business(new BusinessError(500, "90", "Storage unavailable"));
    }
}
