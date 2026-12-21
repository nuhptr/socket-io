import { parseAllowedOrigin, parseBoundedInteger } from "./configuration-parsers.model.js"

const DEFAULT_PORT = 3000
const DEFAULT_ALLOWED_ORIGIN = "http://localhost:3000"
const DEFAULT_MAX_HTTP_BUFFER_SIZE = 16384

export { parseAllowedOrigin, parseBoundedInteger }

/**
 * Builds an immutable, validated server configuration model from environment variables.
 * Use-case: Centralizes environment parsing and validation so the composition root receives safe defaults.
 *
 * @param {Record<string, string | undefined>} [environmentVariables=process.env] - Key-value environment source.
 * @returns {Readonly<{ port: number, allowedClientOrigin: string, maxHttpBufferSize: number }>} Validated configuration.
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

   return Object.freeze({
      port,
      allowedClientOrigin,
      maxHttpBufferSize,
   })
}
