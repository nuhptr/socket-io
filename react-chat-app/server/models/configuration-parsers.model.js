/**
 * Parses and validates an integer environment variable within inclusive bounds.
 *
 * Use-case: Ensures runtime configuration values such as ports, payload byte limits,
 * and rate-limiting thresholds fail fast with clear errors instead of silently coercing
 * malformed strings into unexpected numbers.
 *
 * @param {string | undefined} rawValue - Raw string value read from environment variables.
 * @param {number} defaultValue - Fallback integer used when the variable is unset or blank.
 * @param {string} variableName - Environment variable name included in error messages.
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
