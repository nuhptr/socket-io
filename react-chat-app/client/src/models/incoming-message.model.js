import { MAX_MESSAGE_LENGTH, resolveMaximumMessageLength } from "./chat-configuration.model.js"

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

   const effectiveMaximumLength = resolveMaximumMessageLength(maximumLength)
   const trimmedMessage = rawIncomingMessage.trim()

   if (trimmedMessage.length === 0) {
      return null
   }

   return trimmedMessage.slice(0, effectiveMaximumLength)
}
