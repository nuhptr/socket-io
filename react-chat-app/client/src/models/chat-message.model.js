import { MAX_MESSAGE_LENGTH, resolveMaximumMessageLength } from "./chat-configuration.model.js"
import { normalizeIncomingMessage } from "./incoming-message.model.js"
import { validateOutgoingMessage } from "./outgoing-message.model.js"

export { normalizeIncomingMessage, validateOutgoingMessage }

/**
 * Creates a message validator instance bound to a specific maximum message length.
 * Supports dependency injection into presenters while adhering to Interface Segregation.
 *
 * @param {number} [maximumLength=MAX_MESSAGE_LENGTH] Maximum permitted message length.
 * @returns {{
 *   validateOutgoingMessage: (rawMessage: unknown) => { valid: boolean, sanitizedMessage: string, rejectionReason: string },
 *   normalizeIncomingMessage: (rawIncomingMessage: unknown) => string | null,
 * }} Validator contract consumed by the chat presenter.
 */
export function createChatMessageValidator(maximumLength = MAX_MESSAGE_LENGTH) {
   const effectiveMaximumLength = resolveMaximumMessageLength(maximumLength)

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
