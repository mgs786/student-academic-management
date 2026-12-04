import ShareMessage from "./shareMessages.js";

/**
 * A utility class for standardizing API responses.
 * Provides methods for sending success and failure responses.
 */
export default class Result {
    static success(res, code=200, message=ShareMessage.SUCCESS, data=null) {
        return res.status(code).json({ message, data });
    }

    static failure(res, code=500, message=ShareMessage.FAILURE, data=null) {
        return res.status(code).json({ message, data });
    }
};
