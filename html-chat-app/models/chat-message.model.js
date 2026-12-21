const DEFAULT_MAX_MESSAGE_LENGTH = 500

/**
 * Validates and sanitizes incoming chat message payloads in the domain model layer.
 * Use-case: Rejects non-string, whitespace-only, or oversized payloads before broadcasting to connected clients.
 */
export class ChatMessageValidator {
   /**
    * Creates a ChatMessageValidator configured with a maximum permitted character length.
    * Use-case: Enforces configurable message length limits without coupling validation rules to presenters.
    *
    * @param {object} [options={}] - Validator policy options.
    * @param {number} [options.maximumLength=500] - Maximum allowed trimmed message length.
    */
   constructor({ maximumLength = DEFAULT_MAX_MESSAGE_LENGTH } = {}) {
      if (!Number.isInteger(maximumLength) || maximumLength < 1) {
         throw new RangeError("maximumLength must be a positive integer")
      }

      this.maximumLength = maximumLength
   }

   /**
    * Validates an untrusted chat message payload and returns a structured validation outcome.
    * Use-case: Protects chat broadcasts from malformed types, empty noise, and oversized text flooding.
    *
    * @param {unknown} rawPayload - Untrusted payload received from a Socket.IO client.
    * @returns {{ isValid: true, sanitizedMessage: string } | { isValid: false, rejectionReason: string }} Validation result.
    */
   validateMessage(rawPayload) {
      if (typeof rawPayload !== "string") {
         return {
            isValid: false,
            rejectionReason: "Chat message must be a string",
         }
      }

      const trimmedMessage = rawPayload.trim()
      if (trimmedMessage.length === 0) {
         return {
            isValid: false,
            rejectionReason: "Chat message cannot be empty",
         }
      }

      if (trimmedMessage.length > this.maximumLength) {
         return {
            isValid: false,
            rejectionReason: `Chat message exceeds maximum length of ${this.maximumLength} characters`,
         }
      }

      return {
         isValid: true,
         sanitizedMessage: trimmedMessage,
      }
   }
}
