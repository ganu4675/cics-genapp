package insurance;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

final class Fields {
    private final Map<String, String> input;
    private final Map<String, String> values = new HashMap<>();

    private Fields(Map<String, String> input) {
        this.input = input;
    }

    static long key(String number) {
        if (!number.matches("[0-9]{1,10}") || Long.parseLong(number) == 0) {
            throw BusinessError.invalid("Enter a positive number of up to 10 digits");
        }
        return Long.parseLong(number);
    }

    static void product(String type) {
        if (!Set.of("M", "E", "H", "C").contains(type)) {
            throw BusinessError.unsupported();
        }
    }

    private String text(String name, int size, boolean required) {
        String value = input.getOrDefault(name, "");
        if (value == null || required && value.isBlank()) {
            throw BusinessError.invalid(name + " is required");
        }
        value = value.strip();
        if (name.equals("postcode") || name.equals("zipcode")) {
            value = value.toUpperCase(Locale.ROOT);
        }
        if (value.length() > size) {
            throw BusinessError.invalid(name + " exceeds maximum length " + size);
        }
        values.put(name, value);
        return value;
    }

    private void number(String name, int digits) {
        String value = text(name, digits, true);
        if (!value.matches("[0-9]+")) {
            throw BusinessError.invalid(name + " must be a whole number");
        }
    }

    private void date(String name) {
        String value = text(name, 10, true);
        try {
            if (LocalDate.parse(value).getYear() < 1) {
                throw BusinessError.invalid("Invalid " + name);
            }
        } catch (DateTimeParseException error) {
            throw BusinessError.invalid("Invalid " + name + ". Use YYYY-MM-DD");
        }
    }

    static Map<String, String> customer(Map<String, String> input) {
        Fields fields = new Fields(input);
        fields.text("firstName", 10, true);
        fields.text("lastName", 20, true);
        fields.date("dateOfBirth");
        fields.text("houseName", 20, false);
        fields.text("houseNumber", 4, false);
        fields.text("postcode", 8, false);
        fields.text("phonehome", 20, false);
        fields.text("phonemobile", 20, false);
        fields.text("emailaddress", 100, false);
        return fields.values;
    }

    static Map<String, String> policy(String type, Map<String, String> input) {
        product(type);
        Fields fields = new Fields(input);
        fields.date("issueDate");
        fields.date("expiryDate");
        fields.text("brokersReference", 10, false);
        for (String name : Set.of("brokerId", "payment")) {
            if (input.containsKey(name)) {
                fields.number(name, name.equals("brokerId") ? 10 : 6);
            }
        }
        switch (type) {
            case "M" -> fields.motor();
            case "E" -> fields.endowment();
            case "H" -> fields.house();
            case "C" -> fields.commercial();
        }
        return fields.values;
    }

    private void motor() {
        text("make", 15, true);
        text("model", 15, true);
        number("value", 6);
        text("regNumber", 7, true);
        text("colour", 8, false);
        number("cc", 4);
        date("yearOfManufacture");
        number("premium", 6);
        number("accidents", 6);
    }

    private void endowment() {
        for (String flag : Set.of("withProfits", "equities", "managedFund")) {
            if (!text(flag, 1, true).matches("[YN]")) {
                throw BusinessError.invalid(flag + " must be Y or N");
            }
        }
        text("fundName", 10, true);
        number("term", 2);
        number("sumAssured", 6);
        text("lifeAssured", 31, true);
    }

    private void house() {
        text("propertyType", 15, true);
        number("bedrooms", 3);
        number("value", 8);
        text("houseName", 20, false);
        text("houseNumber", 4, false);
        text("postcode", 8, true);
    }

    private void commercial() {
        text("address", 255, true);
        text("zipcode", 8, true);
        text("latitudeN", 11, false);
        text("longitudeW", 11, false);
        text("customer", 255, true);
        text("propertyType", 255, true);
        for (String risk : Set.of("fire", "crime", "flood", "weather")) {
            number(risk + "Peril", 4);
            number(risk + "Premium", 8);
        }
        number("status", 4);
        text("rejectionReason", 255, false);
    }
}
