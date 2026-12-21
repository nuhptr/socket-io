/**
 * Maximum number of characters preserved from server error descriptions.
 */
export const MAX_SERVER_ERROR_LENGTH = 300

/**
 * Fallback error message shown when the server emits an empty or malformed error payload.
 */
export const DEFAULT_SERVER_ERROR_MESSAGE = "Unable to process chat message."

/**
 * Trims a candidate error string and enforces the maximum error length bound.
 *
 * @param {unknown} candidateText Potential error string from payload or field.
 * @returns {string | null} Bounded non-empty error string, or null when unusable.
 */
function normalizeErrorText(candidateText) {
   if (typeof candidateText !== "string") {
      return null
   }

   const trimmedText = candidateText.trim()
   if (trimmedText.length === 0) {
      return null
   }

   return trimmedText.slice(0, MAX_SERVER_ERROR_LENGTH)
}

/**
 * Extracts a bounded, human-readable error message from a server `"error_message"` payload.
 * Prioritizes `{ reason }`, falls back to `{ message }` or raw strings, and defaults safely.
 *
 * @param {unknown} serverErrorPayload Raw error payload sent by the Socket.IO server.
 * @returns {string} Safe error description suitable for display in the view.
 */
export function extractServerErrorMessage(serverErrorPayload) {
   const directText = normalizeErrorText(serverErrorPayload)
   if (directText !== null) {
      return directText
   }

   if (typeof serverErrorPayload === "object" && serverErrorPayload !== null) {
      const reasonText = normalizeErrorText(serverErrorPayload.reason)
      if (reasonText !== null) {
         return reasonText
      }

      const messageText = normalizeErrorText(serverErrorPayload.message)
      if (messageText !== null) {
         return messageText
      }
   }

   return DEFAULT_SERVER_ERROR_MESSAGE
}
