package insurance;

class BusinessError extends RuntimeException {
    final int status;
    final String code;

    BusinessError(int status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    static BusinessError invalid(String message) {
        return new BusinessError(400, "98", message);
    }

    static BusinessError missing(String message) {
        return new BusinessError(404, "01", message);
    }

    static BusinessError unsupported() {
        return new BusinessError(400, "99", "Unsupported request");
    }
}
