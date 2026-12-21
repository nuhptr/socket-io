import { MAX_MESSAGE_LENGTH } from "./chat-configuration.model.js"

/**
 * Resolves a valid positive integer character limit for chat message validation.
 *
 * @param {unknown} maximumLength Caller-provided maximum character limit.
 * @returns {number} Positive integer character limit.
 */
function resolveMaximumLength(maximumLength) {
   if (Number.isInteger(maximumLength) && maximumLength > 0) {
      return maximumLength
   }

   return MAX_MESSAGE_LENGTH
}

/**
 * Validates and sanitizes an outgoing chat message before emission over the transport layer.
 * Enforces non-empty trimmed text and maximum length bounds to provide immediate feedback in the UI.
 *
 * @param {unknown} rawMessage Unvalidated draft text entered by the user.
 * @param {number} [maximumLength=MAX_MESSAGE_LENGTH] Maximum permitted message length after trimming.
 * @returns {{ valid: boolean, sanitizedMessage: string, rejectionReason: string }} Validation outcome.
 */
export function validateOutgoingMessage(rawMessage, maximumLength = MAX_MESSAGE_LENGTH) {
   const effectiveMaximumLength = resolveMaximumLength(maximumLength)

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

/**
 * Normalizes an incoming message received from the server before displaying it in the chat log.
 * Filters out non-string or blank payloads and enforces a defensive maximum length bound.
 *
 * @param {unknown} rawIncomingMessage Raw payload emitted by the chat server.
 * @param {number} [maximumLength=MAX_MESSAGE_LENGTH] Maximum permitted message length.
 * @returns {string | null} Normalized message string, or null when the payload should be ignored.
 */
export function normalizeIncomingMessage(rawIncomingMessage, maximumLength = MAX_MESSAGE_LENGTH) {
   if (typeof rawIncomingMessage !== "string") {
      return null
   }

   const effectiveMaximumLength = resolveMaximumLength(maximumLength)
   const trimmedMessage = rawIncomingMessage.trim()

   if (trimmedMessage.length === 0) {
      return null
   }

   return trimmedMessage.slice(0, effectiveMaximumLength)
}

/**
 * Creates a message validator instance bound to a specific maximum message length.
 * Supports dependency injection into presenters while adhering to the Interface Segregation Principle.
 *
 * @param {number} [maximumLength=MAX_MESSAGE_LENGTH] Maximum permitted message length.
 * @returns {{
 *   validateOutgoingMessage: (rawMessage: unknown) => { valid: boolean, sanitizedMessage: string, rejectionReason: string },
 *   normalizeIncomingMessage: (rawIncomingMessage: unknown) => string | null,
 * }} Validator contract consumed by the chat presenter.
 */
export function createChatMessageValidator(maximumLength = MAX_MESSAGE_LENGTH) {
   const effectiveMaximumLength = resolveMaximumLength(maximumLength)

   return {
      /**
       * Validates an outgoing draft message using the configured maximum length.
       *
       * @param {unknown} rawMessage Unvalidated draft text.
       * @returns {{ valid: boolean, sanitizedMessage: string, rejectionReason: string }} Validation outcome.
       */
      validateOutgoingMessage(rawMessage) {
         return validateOutgoingMessage(rawMessage, effectiveMaximumLength)
      },

      /**
       * Normalizes an incoming server message using the configured maximum length.
       *
       * @param {unknown} rawIncomingMessage Unvalidated incoming payload.
       * @returns {string | null} Normalized message text or null.
       */
      normalizeIncomingMessage(rawIncomingMessage) {
         return normalizeIncomingMessage(rawIncomingMessage, effectiveMaximumLength)
      },
   }
}
