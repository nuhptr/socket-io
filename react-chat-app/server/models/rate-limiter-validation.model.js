/**
 * Validates constructor configuration values for a sliding-window rate limiter.
 *
 * Use-case: Ensures rate-limiting quotas and clock providers fail fast on invalid
 * startup arguments before accepting socket connections.
 *
 * @param {number} maximumEvents - Maximum permitted events per window.
 * @param {number} windowMilliseconds - Sliding-window duration in milliseconds.
 * @param {() => number} timestampProvider - Clock function returning current epoch milliseconds.
 * @returns {void}
 */
export function validateRateLimiterOptions(maximumEvents, windowMilliseconds, timestampProvider) {
   if (!Number.isSafeInteger(maximumEvents) || maximumEvents < 1) {
      throw new Error("Invalid maximumEvents: expected a positive safe integer.")
   }

   if (!Number.isSafeInteger(windowMilliseconds) || windowMilliseconds < 1) {
      throw new Error("Invalid windowMilliseconds: expected a positive safe integer.")
   }

   if (typeof timestampProvider !== "function") {
      throw new TypeError("Invalid timestampProvider: expected a function returning milliseconds.")
   }
}

/**
 * Validates per-event rate-limiter evaluation inputs.
 *
 * Use-case: Guards `SlidingWindowRateLimiter.isAllowed` against invalid timestamps
 * and empty socket identifiers.
 *
 * @param {unknown} socketIdentifier - Candidate client socket identifier.
 * @param {unknown} currentTimestamp - Candidate epoch timestamp in milliseconds.
 * @returns {boolean} `true` when the socket identifier is a non-empty string.
 */
export function validateRateLimiterEvaluationInputs(socketIdentifier, currentTimestamp) {
   if (typeof socketIdentifier !== "string" || socketIdentifier.trim().length === 0) {
      return false
   }

   if (typeof currentTimestamp !== "number" || !Number.isFinite(currentTimestamp)) {
      throw new TypeError("Invalid currentTimestamp: expected a finite number.")
   }

   return true
}
