import { MAX_MESSAGE_LENGTH, resolveMaximumMessageLength } from "./chat-configuration.model.js"

/**
 * Validates and sanitizes an outgoing chat message before emission over the transport layer.
 * Enforces non-empty trimmed text and maximum length bounds for immediate UI feedback.
 *
 * @param {unknown} rawMessage Unvalidated draft text entered by the user.
 * @param {number} [maximumLength=MAX_MESSAGE_LENGTH] Maximum permitted length after trimming.
 * @returns {{ valid: boolean, sanitizedMessage: string, rejectionReason: string }} Validation result.
 */
export function validateOutgoingMessage(rawMessage, maximumLength = MAX_MESSAGE_LENGTH) {
   const effectiveMaximumLength = resolveMaximumMessageLength(maximumLength)

   if (typeof rawMessage !== "string") {
      return {
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message must be valid text.",
      }
   }

   const trimmedMessage = rawMessage.trim()

   if (trimmedMessage.length === 0) {
      return {
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message cannot be empty.",
      }
   }

   if (trimmedMessage.length > effectiveMaximumLength) {
      return {
         valid: false,
         sanitizedMessage: "",
         rejectionReason: `Message cannot exceed ${effectiveMaximumLength} characters.`,
      }
   }

   return {
      valid: true,
      sanitizedMessage: trimmedMessage,
      rejectionReason: "",
   }
}
