const DEFAULT_PORT = 3000
const DEFAULT_ALLOWED_ORIGIN = "http://localhost:3000"
const DEFAULT_MAX_HTTP_BUFFER_SIZE = 16384
const DEFAULT_MAX_MESSAGE_LENGTH = 500
const DEFAULT_RATE_LIMIT_MAX_EVENTS = 20
const DEFAULT_RATE_LIMIT_WINDOW_MS = 10000

/**
 * Parses and validates a bounded integer environment variable.
 * Use-case: Ensures ports, payload limits, message lengths, and rate-limit thresholds stay within safe bounds.
 *
 * @param {string | undefined} rawValue - Raw environment variable string.
 * @param {number} fallbackValue - Default integer used when the variable is unset.
 * @param {number} minimumValue - Inclusive lower bound for validation.
 * @param {number} maximumValue - Inclusive upper bound for validation.
 * @param {string} variableName - Environment variable name for descriptive errors.
 * @returns {number} Validated integer value.
 */
export function parseBoundedInteger(
   rawValue,
   fallbackValue,
   minimumValue,
   maximumValue,
   variableName,
) {
   if (rawValue === undefined || rawValue === "") {
      return fallbackValue
   }

   const trimmedValue = String(rawValue).trim()
   if (!/^\d+$/.test(trimmedValue)) {
      throw new RangeError(
         `${variableName} must be an integer between ${minimumValue} and ${maximumValue}`,
      )
   }

   const parsedNumber = Number.parseInt(trimmedValue, 10)
   if (parsedNumber < minimumValue || parsedNumber > maximumValue) {
      throw new RangeError(`${variableName} must be between ${minimumValue} and ${maximumValue}`)
   }

   return parsedNumber
}

/**
 * Parses and validates an explicit HTTP or HTTPS CORS origin.
 * Use-case: Prevents wildcard or malformed origins from weakening Socket.IO cross-origin boundaries.
 *
 * @param {string | undefined} rawOrigin - Raw STANDALONE_CLIENT_ORIGIN string.
 * @param {string} fallbackOrigin - Default origin used when the variable is unset.
 * @returns {string} Validated origin string without trailing slashes.
 */
export function parseAllowedOrigin(rawOrigin, fallbackOrigin) {
   const candidateOrigin =
      rawOrigin === undefined || String(rawOrigin).trim() === ""
         ? fallbackOrigin
         : String(rawOrigin).trim()

   if (candidateOrigin === "*") {
      throw new TypeError("STANDALONE_CLIENT_ORIGIN must be an explicit origin and cannot be '*'")
   }

   let parsedUrl
   try {
      parsedUrl = new URL(candidateOrigin)
   } catch (parseError) {
      throw new TypeError("STANDALONE_CLIENT_ORIGIN must be a valid HTTP or HTTPS URL", {
         cause: parseError,
      })
   }

   if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      throw new TypeError("STANDALONE_CLIENT_ORIGIN must use http: or https: protocol")
   }

   return parsedUrl.origin
}

/**
 * Builds an immutable, validated server configuration model from environment variables.
 * Use-case: Centralizes server, validation, and rate-limit policy settings for the HTML chat module.
 *
 * @param {Record<string, string | undefined>} [environmentVariables=process.env] - Key-value environment source.
 * @returns {Readonly<{ port: number, allowedClientOrigin: string, maxHttpBufferSize: number, maxMessageLength: number, rateLimitMaxEvents: number, rateLimitWindowMs: number }>} Validated configuration.
 */
export function createServerConfiguration(environmentVariables = process.env) {
   const port = parseBoundedInteger(environmentVariables.PORT, DEFAULT_PORT, 1, 65535, "PORT")
   const allowedClientOrigin = parseAllowedOrigin(
      environmentVariables.STANDALONE_CLIENT_ORIGIN,
      DEFAULT_ALLOWED_ORIGIN,
   )
   const maxHttpBufferSize = parseBoundedInteger(
      environmentVariables.SOCKET_MAX_HTTP_BUFFER_SIZE,
      DEFAULT_MAX_HTTP_BUFFER_SIZE,
      1024,
      1048576,
      "SOCKET_MAX_HTTP_BUFFER_SIZE",
   )
   const maxMessageLength = parseBoundedInteger(
      environmentVariables.MAX_MESSAGE_LENGTH,
      DEFAULT_MAX_MESSAGE_LENGTH,
      1,
      2000,
      "MAX_MESSAGE_LENGTH",
   )
   const rateLimitMaxEvents = parseBoundedInteger(
      environmentVariables.SOCKET_RATE_LIMIT_MAX_EVENTS,
      DEFAULT_RATE_LIMIT_MAX_EVENTS,
      1,
      500,
      "SOCKET_RATE_LIMIT_MAX_EVENTS",
   )
   const rateLimitWindowMs = parseBoundedInteger(
      environmentVariables.SOCKET_RATE_LIMIT_WINDOW_MS,
      DEFAULT_RATE_LIMIT_WINDOW_MS,
      1000,
      60000,
      "SOCKET_RATE_LIMIT_WINDOW_MS",
   )

   return Object.freeze({
      port,
      allowedClientOrigin,
      maxHttpBufferSize,
      maxMessageLength,
      rateLimitMaxEvents,
      rateLimitWindowMs,
   })
}
