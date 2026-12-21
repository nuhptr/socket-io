import {
   parseClientOriginValue,
   parseIntegerConfigurationValue,
} from "./configuration-parsers.model.js"

/** Default TCP port used when `REACT_CHAT_SERVER_PORT` is not provided. */
export const DEFAULT_SERVER_PORT = 5000

/** Default allowed browser origin used when `CLIENT_ORIGIN` is not provided. */
export const DEFAULT_CLIENT_ORIGIN = "http://localhost:5173"

/** Default Socket.IO HTTP buffer limit in bytes (16 KiB) against oversized payloads. */
export const DEFAULT_SOCKET_MAX_HTTP_BUFFER_SIZE = 16384

/** Default maximum allowed character length for sanitized chat messages. */
export const DEFAULT_MAX_MESSAGE_LENGTH = 500

/** Default maximum socket message events permitted within a single rate-limit window. */
export const DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS = 20

/** Default sliding-window duration in milliseconds for per-socket rate limiting. */
export const DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS = 10000

const CONFIGURATION_BOUNDS = Object.freeze({
   port: { minimumValue: 1, maximumValue: 65535 },
   maxHttpBufferSize: { minimumValue: 1024, maximumValue: 1048576 },
   maxMessageLength: { minimumValue: 1, maximumValue: 2000 },
   rateLimitMaxEvents: { minimumValue: 1, maximumValue: 500 },
   rateLimitWindowMilliseconds: { minimumValue: 1000, maximumValue: 60000 },
})

/**
 * Builds and freezes the validated server configuration from environment variables.
 * Use-case: Centralizes all security, transport, and rate-limiting settings into a Model.
 * @param {Record<string, string | undefined>} [environmentVariables=process.env] - Source env map.
 * @returns {Readonly<Record<string, string | number>>} Immutable validated configuration object.
 */
export function createServerConfiguration(environmentVariables = process.env) {
   const port = parseIntegerConfigurationValue(
      environmentVariables.REACT_CHAT_SERVER_PORT,
      DEFAULT_SERVER_PORT,
      "REACT_CHAT_SERVER_PORT",
      CONFIGURATION_BOUNDS.port.minimumValue,
      CONFIGURATION_BOUNDS.port.maximumValue,
   )
   const clientOrigin = parseClientOriginValue(
      environmentVariables.CLIENT_ORIGIN,
      DEFAULT_CLIENT_ORIGIN,
   )
   const maxHttpBufferSize = parseIntegerConfigurationValue(
      environmentVariables.SOCKET_MAX_HTTP_BUFFER_SIZE,
      DEFAULT_SOCKET_MAX_HTTP_BUFFER_SIZE,
      "SOCKET_MAX_HTTP_BUFFER_SIZE",
      CONFIGURATION_BOUNDS.maxHttpBufferSize.minimumValue,
      CONFIGURATION_BOUNDS.maxHttpBufferSize.maximumValue,
   )
   const maxMessageLength = parseIntegerConfigurationValue(
      environmentVariables.MAX_MESSAGE_LENGTH,
      DEFAULT_MAX_MESSAGE_LENGTH,
      "MAX_MESSAGE_LENGTH",
      CONFIGURATION_BOUNDS.maxMessageLength.minimumValue,
      CONFIGURATION_BOUNDS.maxMessageLength.maximumValue,
   )
   const rateLimitMaxEvents = parseIntegerConfigurationValue(
      environmentVariables.SOCKET_RATE_LIMIT_MAX_EVENTS,
      DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS,
      "SOCKET_RATE_LIMIT_MAX_EVENTS",
      CONFIGURATION_BOUNDS.rateLimitMaxEvents.minimumValue,
      CONFIGURATION_BOUNDS.rateLimitMaxEvents.maximumValue,
   )
   const rateLimitWindowMilliseconds = parseIntegerConfigurationValue(
      environmentVariables.SOCKET_RATE_LIMIT_WINDOW_MS,
      DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS,
      "SOCKET_RATE_LIMIT_WINDOW_MS",
      CONFIGURATION_BOUNDS.rateLimitWindowMilliseconds.minimumValue,
      CONFIGURATION_BOUNDS.rateLimitWindowMilliseconds.maximumValue,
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
