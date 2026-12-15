package insurance;

import java.util.Map;

record Ledger(long nextCustomer, long nextPolicy, Map<Long, Map<String, String>> customers,
              Map<Long, Map<String, String>> policies) {
    Ledger advanceCustomer() {
        return new Ledger(nextCustomer + 1, nextPolicy, customers, policies);
    }

    Ledger advancePolicy() {
        return new Ledger(nextCustomer, nextPolicy + 1, customers, policies);
    }
}
