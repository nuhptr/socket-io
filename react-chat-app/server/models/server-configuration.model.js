import {
   parseClientOriginValue,
   parseIntegerConfigurationValue,
} from "./configuration-parsers.model.js"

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
 * Builds and freezes the validated server configuration from environment variables.
 *
 * Use-case: Centralizes all server security, transport, and rate-limiting settings into
 * an immutable Model consumed by the composition root at startup.
 *
 * @param {Record<string, string | undefined>} [environmentVariables=process.env] - Source env map.
 * @returns {Readonly<Record<string, string | number>>} Immutable validated configuration object.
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
