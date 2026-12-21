import { parseAllowedOrigin, parseBoundedInteger } from "./configuration-parsers.model.js"

const DEFAULT_PORT = 3000
const DEFAULT_ALLOWED_ORIGIN = "http://localhost:3000"
const DEFAULT_MAX_HTTP_BUFFER_SIZE = 16384
const DEFAULT_MAX_MESSAGE_LENGTH = 500
const DEFAULT_RATE_LIMIT_MAX_EVENTS = 20
const DEFAULT_RATE_LIMIT_WINDOW_MS = 10000

export { parseAllowedOrigin, parseBoundedInteger }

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
