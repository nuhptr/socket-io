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
 * Parses and validates an explicit HTTP or HTTPS CORS origin without embedded credentials.
 * Use-case: Prevents wildcard, credential-bearing, or malformed origins from weakening Socket.IO boundaries.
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
   if (parsedUrl.username !== "" || parsedUrl.password !== "") {
      throw new TypeError("STANDALONE_CLIENT_ORIGIN must not contain credentials")
   }

   return parsedUrl.origin
}
