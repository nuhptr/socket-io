/**
 * Default TCP port used when `REACT_CHAT_SERVER_PORT` is not provided.
 */
export const DEFAULT_SERVER_PORT = 5000

/**
 * Default allowed browser origin used when `CLIENT_ORIGIN` is not provided.
 */
export const DEFAULT_CLIENT_ORIGIN = "http://localhost:5173"

/**
 * Default Socket.IO HTTP buffer limit in bytes (16 KiB) to guard against oversized payloads.
 */
export const DEFAULT_SOCKET_MAX_HTTP_BUFFER_SIZE = 16384

/**
 * Default maximum allowed character length for sanitized chat messages.
 */
export const DEFAULT_MAX_MESSAGE_LENGTH = 500

/**
 * Default maximum number of socket message events permitted within a single rate-limit window.
 */
export const DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS = 20

/**
 * Default sliding-window duration in milliseconds for per-socket rate limiting.
 */
export const DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS = 10000

const MINIMUM_TCP_PORT = 1
const MAXIMUM_TCP_PORT = 65535

/**
 * Parses and validates an integer environment variable within inclusive bounds.
 *
 * Use-case: Ensures runtime configuration values such as ports, payload byte limits,
 * and rate-limiting thresholds fail fast with clear errors instead of silently coercing
 * malformed strings into unexpected numbers.
 *
 * @param {string | undefined} rawValue - Raw string value read from environment variables.
 * @param {number} defaultValue - Fallback integer used when the environment variable is unset or blank.
 * @param {string} variableName - Environment variable name included in validation error messages.
 * @param {number} [minimumValue=1] - Minimum permitted integer value.
 * @param {number} [maximumValue=Number.MAX_SAFE_INTEGER] - Maximum permitted integer value.
 * @returns {number} Validated safe integer within the configured bounds.
 */
export function parseIntegerConfigurationValue(
   rawValue,
   defaultValue,
   variableName,
   minimumValue = 1,
   maximumValue = Number.MAX_SAFE_INTEGER,
) {
   if (rawValue === undefined || rawValue === null) {
      return defaultValue
   }

   const trimmedValue = String(rawValue).trim()
   if (trimmedValue.length === 0) {
      return defaultValue
   }

   if (!/^\d+$/.test(trimmedValue)) {
      throw new Error(
         `Invalid ${variableName}: expected an integer between ${minimumValue} and ${maximumValue}.`,
      )
   }

   const parsedNumber = Number(trimmedValue)
   if (
      !Number.isSafeInteger(parsedNumber) ||
      parsedNumber < minimumValue ||
      parsedNumber > maximumValue
   ) {
      throw new Error(
         `Invalid ${variableName}: expected an integer between ${minimumValue} and ${maximumValue}.`,
      )
   }

   return parsedNumber
}

/**
 * Parses and validates the allowed CORS client origin URL.
 *
 * Use-case: Prevents accidental open wildcard (`*`) or malformed origin configuration
 * on Express and Socket.IO CORS middleware.
 *
 * @param {string | undefined} rawOrigin - Raw origin string from `CLIENT_ORIGIN`.
 * @param {string} defaultOrigin - Default origin used when `CLIENT_ORIGIN` is unset or blank.
 * @returns {string} Canonical origin string (`scheme://host[:port]`).
 */
export function parseClientOriginValue(rawOrigin, defaultOrigin) {
   if (rawOrigin === undefined || rawOrigin === null) {
      return defaultOrigin
   }

   const trimmedOrigin = String(rawOrigin).trim()
   if (trimmedOrigin.length === 0) {
      return defaultOrigin
   }

   if (trimmedOrigin === "*") {
      throw new Error("Invalid CLIENT_ORIGIN: wildcard '*' is not permitted.")
   }

   let parsedUrl
   try {
      parsedUrl = new URL(trimmedOrigin)
   } catch {
      throw new Error("Invalid CLIENT_ORIGIN: must be a valid http or https origin URL.")
   }

   const hasValidProtocol = parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:"
   const hasUnexpectedPathOrQuery =
      parsedUrl.pathname !== "/" || parsedUrl.search.length > 0 || parsedUrl.hash.length > 0

   if (!hasValidProtocol || hasUnexpectedPathOrQuery) {
      throw new Error(
         "Invalid CLIENT_ORIGIN: must be an http or https origin without paths, queries, or hashes.",
      )
   }

   return parsedUrl.origin
}

/**
 * Builds and freezes the validated server configuration from environment variables.
 *
 * Use-case: Centralizes all server security, transport, and rate-limiting settings into
 * an immutable Model consumed by the composition root at startup.
 *
 * @param {Record<string, string | undefined>} [environmentVariables=process.env] - Source environment map.
 * @returns {Readonly<{
 *   port: number,
 *   clientOrigin: string,
 *   maxHttpBufferSize: number,
 *   maxMessageLength: number,
 *   rateLimitMaxEvents: number,
 *   rateLimitWindowMilliseconds: number,
 * }>} Immutable validated configuration object.
 */
export function createServerConfiguration(environmentVariables = process.env) {
   const port = parseIntegerConfigurationValue(
      environmentVariables.REACT_CHAT_SERVER_PORT,
      DEFAULT_SERVER_PORT,
      "REACT_CHAT_SERVER_PORT",
      MINIMUM_TCP_PORT,
      MAXIMUM_TCP_PORT,
   )

   const clientOrigin = parseClientOriginValue(
      environmentVariables.CLIENT_ORIGIN,
      DEFAULT_CLIENT_ORIGIN,
   )

   const maxHttpBufferSize = parseIntegerConfigurationValue(
      environmentVariables.SOCKET_MAX_HTTP_BUFFER_SIZE,
      DEFAULT_SOCKET_MAX_HTTP_BUFFER_SIZE,
      "SOCKET_MAX_HTTP_BUFFER_SIZE",
   )

   const maxMessageLength = parseIntegerConfigurationValue(
      environmentVariables.MAX_MESSAGE_LENGTH,
      DEFAULT_MAX_MESSAGE_LENGTH,
      "MAX_MESSAGE_LENGTH",
   )

   const rateLimitMaxEvents = parseIntegerConfigurationValue(
      environmentVariables.SOCKET_RATE_LIMIT_MAX_EVENTS,
      DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS,
      "SOCKET_RATE_LIMIT_MAX_EVENTS",
   )

   const rateLimitWindowMilliseconds = parseIntegerConfigurationValue(
      environmentVariables.SOCKET_RATE_LIMIT_WINDOW_MS,
      DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS,
      "SOCKET_RATE_LIMIT_WINDOW_MS",
   )

   return Object.freeze({
      port,
      clientOrigin,
      maxHttpBufferSize,
      maxMessageLength,
      rateLimitMaxEvents,
      rateLimitWindowMilliseconds,
   })
}
