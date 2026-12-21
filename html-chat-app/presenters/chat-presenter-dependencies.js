/**
 * Validates all injected ports and domain policy dependencies required by ChatPresenter.
 * Use-case: Enforces fail-fast dependency inversion checks while keeping the presenter class concise.
 *
 * @param {Record<string, unknown>} dependencies - Injected presenter ports and domain policies.
 * @returns {void}
 */
export function assertChatPresenterDependencies(dependencies) {
   const { transportPort, loggerPort, messageValidator, rateLimiter } = dependencies ?? {}

   if (
      !transportPort ||
      typeof transportPort.onConnection !== "function" ||
      typeof transportPort.broadcastEvent !== "function"
   ) {
      throw new TypeError("transportPort with onConnection and broadcastEvent methods is required")
   }

   if (
      !loggerPort ||
      typeof loggerPort.logInformation !== "function" ||
      typeof loggerPort.logWarning !== "function"
   ) {
      throw new TypeError("loggerPort with logInformation and logWarning methods is required")
   }

   if (!messageValidator || typeof messageValidator.validateMessage !== "function") {
      throw new TypeError("messageValidator with a validateMessage method is required")
   }

   if (
      !rateLimiter ||
      typeof rateLimiter.consumeEvent !== "function" ||
      typeof rateLimiter.clearClient !== "function"
   ) {
      throw new TypeError("rateLimiter with consumeEvent and clearClient methods is required")
   }
}
