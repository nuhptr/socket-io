/**
 * Parses and validates an integer environment variable within inclusive bounds.
 * Use-case: Ensures ports, buffer sizes, and rate-limit settings fail fast on bad inputs.
 * @param {string | undefined} rawValue - Raw string value read from environment variables.
 * @param {number} defaultValue - Fallback integer when the variable is unset or blank.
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
 * Use-case: Rejects wildcards, embedded credentials, paths, queries, and non-HTTP origins.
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

   let parsedOriginUrl
   try {
      parsedOriginUrl = new URL(trimmedOrigin)
   } catch {
      throw new Error("Invalid CLIENT_ORIGIN: must be a valid http or https origin URL.")
   }

   const hasValidProtocol =
      parsedOriginUrl.protocol === "http:" || parsedOriginUrl.protocol === "https:"
   const hasEmbeddedCredentials =
      parsedOriginUrl.username.length > 0 || parsedOriginUrl.password.length > 0
   const hasUnexpectedPathOrQuery =
      parsedOriginUrl.pathname !== "/" ||
      parsedOriginUrl.search.length > 0 ||
      parsedOriginUrl.hash.length > 0

   if (!hasValidProtocol || hasEmbeddedCredentials || hasUnexpectedPathOrQuery) {
      throw new Error(
         "Invalid CLIENT_ORIGIN: must be an http or https origin without credentials, paths, queries, or hashes.",
      )
   }

   return parsedOriginUrl.origin
}
