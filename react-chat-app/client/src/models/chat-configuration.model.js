/**
 * Default Socket.IO server address used when no environment override is provided.
 */
export const DEFAULT_SOCKET_SERVER_ADDRESS = "http://localhost:5000"

/**
 * Maximum number of characters allowed in a single chat message.
 */
export const MAX_MESSAGE_LENGTH = 500

/**
 * Validates and normalizes the Socket.IO server address from environment configuration.
 * Ensures only safe HTTP or HTTPS endpoints are accepted, falling back to localhost otherwise.
 *
 * @param {unknown} candidateServerAddress Raw server address value read from environment variables.
 * @returns {string} Validated Socket.IO server address.
 */
export function resolveSocketServerAddress(candidateServerAddress) {
   if (typeof candidateServerAddress !== "string") {
      return DEFAULT_SOCKET_SERVER_ADDRESS
   }

   const trimmedServerAddress = candidateServerAddress.trim()

   if (trimmedServerAddress.length === 0) {
      return DEFAULT_SOCKET_SERVER_ADDRESS
   }

   try {
      const parsedServerAddress = new URL(trimmedServerAddress)

      if (parsedServerAddress.protocol !== "http:" && parsedServerAddress.protocol !== "https:") {
         return DEFAULT_SOCKET_SERVER_ADDRESS
      }

      return trimmedServerAddress
   } catch {
      return DEFAULT_SOCKET_SERVER_ADDRESS
   }
}

/**
 * Builds an immutable client configuration object for the chat application.
 * Used at the composition root to inject environment-derived settings without coupling modules to Vite globals.
 *
 * @param {Record<string, unknown> | undefined} environmentVariables Optional environment map, defaulting to `import.meta.env`.
 * @returns {{ socketServerAddress: string, maximumMessageLength: number }} Frozen client configuration object.
 */
export function createChatConfiguration(environmentVariables = import.meta.env) {
   const socketServerAddress = resolveSocketServerAddress(
      environmentVariables?.VITE_SOCKET_SERVER_URL,
   )

   return Object.freeze({
      socketServerAddress,
      maximumMessageLength: MAX_MESSAGE_LENGTH,
   })
}
