import { DEFAULT_MAX_MESSAGE_LENGTH } from "./server-configuration.model.js"

/**
 * Validates and sanitizes incoming chat message payloads before broadcasting.
 *
 * Use-case: Enforces strict payload type, non-empty content, whitespace normalization,
 * and length limits so untrusted client socket events cannot broadcast invalid or
 * oversized messages to connected participants.
 */
export class ChatMessageValidator {
   /**
    * Initializes a chat message validator with a bounded maximum message length.
    *
    * Use-case: Configures the domain validation policy from server configuration during startup.
    *
    * @param {{ maxMessageLength?: number }} [options={}] - Validator configuration options.
    */
   constructor(options = {}) {
      const { maxMessageLength = DEFAULT_MAX_MESSAGE_LENGTH } = options

      if (!Number.isSafeInteger(maxMessageLength) || maxMessageLength < 1) {
         throw new Error("Invalid maxMessageLength: expected a positive safe integer.")
      }

      this.maxMessageLength = maxMessageLength
   }

   /**
    * Validates and trims a raw incoming socket message payload.
    *
    * Use-case: Called by the chat presenter for every incoming `"message"` socket event
    * before deciding whether to broadcast the message or notify the sender of an error.
    *
    * @param {unknown} rawMessagePayload - Untrusted payload received from a client socket.
    * @returns {Readonly<{
    *   valid: boolean,
    *   sanitizedMessage: string,
    *   rejectionReason: string | null,
    * }>} Frozen validation outcome containing the trimmed message or rejection reason.
    */
   validate(rawMessagePayload) {
      if (typeof rawMessagePayload !== "string") {
         return Object.freeze({
            valid: false,
            sanitizedMessage: "",
            rejectionReason: "Message payload must be a string.",
         })
      }

      const sanitizedMessage = rawMessagePayload.trim()
      if (sanitizedMessage.length === 0) {
         return Object.freeze({
            valid: false,
            sanitizedMessage: "",
            rejectionReason: "Message cannot be empty.",
         })
      }

      if (sanitizedMessage.length > this.maxMessageLength) {
         return Object.freeze({
            valid: false,
            sanitizedMessage: "",
            rejectionReason: `Message exceeds maximum allowed length of ${this.maxMessageLength} characters.`,
         })
      }

      return Object.freeze({
         valid: true,
         sanitizedMessage,
         rejectionReason: null,
      })
   }
}
