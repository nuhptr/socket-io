/**
 * Extracts a human-readable error message from a server `"error_message"` payload.
 *
 * @param {unknown} serverErrorPayload Raw error payload sent by the Socket.IO server.
 * @returns {string} Safe error description suitable for display in the view.
 */
export function extractServerErrorMessage(serverErrorPayload) {
   if (typeof serverErrorPayload === "string" && serverErrorPayload.trim().length > 0) {
      return serverErrorPayload.trim()
   }

   if (
      typeof serverErrorPayload === "object" &&
      serverErrorPayload !== null &&
      typeof serverErrorPayload.message === "string" &&
      serverErrorPayload.message.trim().length > 0
   ) {
      return serverErrorPayload.message.trim()
   }

   return "Unable to process chat message."
}
