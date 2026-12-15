package insurance;

import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class FieldsTest {
    @Test
    void keysAcceptPaddingButRejectSignsZeroAndOverflow() {
        assertEquals(2, Fields.key("0000000002"));
        for (String invalid : new String[]{"0", "-1", "1.5", "10000000000"}) {
            assertThrows(BusinessError.class, () -> Fields.key(invalid));
        }
    }

    @Test
    void normalizesPostcodesAndDropsClientAssignedIds() {
        var record = Fields.customer(Map.of("firstName", "Ada", "lastName", "Lane",
                "dateOfBirth", "1980-03-14", "postcode", " ab12cd ", "customerNumber", "1"));
        assertEquals("AB12CD", record.get("postcode"));
        assertFalse(record.containsKey("customerNumber"));
    }
}
