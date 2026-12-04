import winston from "winston";
import util from "util";

// (TP: ChatGPT) A nice logger that provides more features than console.log (e.g., timestamps, log levels).
// It is not necessary to use; it's just an alternative to consider to console.log.
export const logger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: "HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
      // Format message nicely (if it’s an object or array)
      const inspectedMessage =
        typeof message === "object"
          ? util.inspect(message, { depth: null, colors: true })
          : message;

      // Include extra metadata fields if any
      const inspectedMeta =
        Object.keys(meta).length > 0 ? util.inspect(meta, { depth: null, colors: true }) : "";

      // Final formatted string
      return stack
        ? `[${timestamp}] ${level}: ${stack}`
        : `[${timestamp}] ${level}: ${inspectedMessage} ${inspectedMeta}`;
    })
  ),
  transports: [new winston.transports.Console()],
});
