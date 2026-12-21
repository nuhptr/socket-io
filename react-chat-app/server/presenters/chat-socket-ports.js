/**
 * Validates that a required dependency object exposes all expected method signatures.
 *
 * Use-case: Enforces Dependency Inversion and Interface Segregation boundaries at runtime
 * when constructing the presenter or accepting client socket adapters.
 *
 * @param {unknown} portInstance - Candidate dependency instance.
 * @param {string} portName - Human-readable port name for error reporting.
 * @param {string[]} requiredMethods - Method names that must exist as functions on the port.
 * @returns {void}
 */
export function assertPortContract(portInstance, portName, requiredMethods) {
   if (!portInstance || typeof portInstance !== "object") {
      throw new TypeError(`Missing required ${portName} dependency.`)
   }

   for (const methodName of requiredMethods) {
      if (typeof portInstance[methodName] !== "function") {
         throw new TypeError(`Invalid ${portName}: missing required method '${methodName}'.`)
      }
   }
}

/**
 * Validates all injected presenter dependencies against their narrow port contracts.
 *
 * Use-case: Guarantees `ChatSocketPresenter` fails fast at startup if any port is missing
 * or violates the expected interface.
 *
 * @param {unknown} dependencies - Candidate presenter dependency bundle.
 * @returns {void}
 */
export function assertPresenterDependencies(dependencies) {
   if (!dependencies || typeof dependencies !== "object") {
      throw new TypeError("ChatSocketPresenter requires a dependencies object.")
   }

   const { broadcastPort, loggerPort, messageValidator, rateLimiter } = dependencies

   assertPortContract(broadcastPort, "broadcastPort", ["broadcastMessage"])
   assertPortContract(loggerPort, "loggerPort", ["info", "warn"])
   assertPortContract(messageValidator, "messageValidator", ["validate"])
   assertPortContract(rateLimiter, "rateLimiter", ["isAllowed", "clear"])
}

/**
 * Validates a client socket port passed to `ChatSocketPresenter.handleConnection`.
 *
 * Use-case: Ensures connected socket adapters provide a safe string identifier and all
 * lifecycle hooks before subscribing event listeners.
 *
 * @param {unknown} clientSocket - Candidate client socket adapter port.
 * @returns {void}
 */
export function assertClientSocketPort(clientSocket) {
   assertPortContract(clientSocket, "clientSocket", ["onMessage", "onDisconnect", "emitError"])

   if (typeof clientSocket.identifier !== "string" || clientSocket.identifier.trim().length === 0) {
      throw new TypeError("Invalid clientSocket: expected a non-empty string identifier.")
   }
}

/**
 * Logs a message rejection warning and emits a private `"error_message"` event to the sender.
 *
 * Use-case: Centralizes private sender error feedback and safe warning logging for both
 * rate-limit and payload-validation rejections.
 *
 * @param {Record<string, unknown>} clientSocket - Offending sender socket port.
 * @param {Record<string, unknown>} loggerPort - Structured logger port.
 * @param {string} warningMessage - Safe diagnostic log description.
 * @param {string} rejectionReason - Client-facing error reason.
 * @param {Record<string, unknown>} [metadata={}] - Additional scalar log metadata.
 * @returns {void}
 */
export function emitMessageRejection(
   clientSocket,
   loggerPort,
   warningMessage,
   rejectionReason,
   metadata = {},
) {
   loggerPort.warn(warningMessage, { socketIdentifier: clientSocket.identifier, ...metadata })
   clientSocket.emitError({ reason: rejectionReason })
}
