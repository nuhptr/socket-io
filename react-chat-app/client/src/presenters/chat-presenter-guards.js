/**
 * Validates that all required MVP dependencies are provided to `ChatPresenter`.
 *
 * @param {{ view?: object, transport?: object, messageValidator?: object }} dependencies Injected dependencies.
 * @returns {void}
 */
export function assertPresenterDependencies({ view, transport, messageValidator }) {
   if (!view || !transport || !messageValidator) {
      throw new TypeError("ChatPresenter requires view, transport, and messageValidator.")
   }
}

/**
 * Normalizes an incoming transport payload using the injected validator or a safe string fallback.
 *
 * @param {object} messageValidator Injected validator contract.
 * @param {unknown} rawIncomingMessage Raw incoming payload from the transport layer.
 * @returns {string | null} Normalized message string, or null when the payload should be ignored.
 */
export function resolveNormalizedIncomingMessage(messageValidator, rawIncomingMessage) {
   if (typeof messageValidator.normalizeIncomingMessage === "function") {
      return messageValidator.normalizeIncomingMessage(rawIncomingMessage)
   }

   if (typeof rawIncomingMessage === "string" && rawIncomingMessage.trim().length > 0) {
      return rawIncomingMessage.trim()
   }

   return null
}

/**
 * Resolves the error message to display when the user edits the draft input.
 * Clears stale validation errors on empty or valid input and surfaces length violations early.
 *
 * @param {object} messageValidator Injected validator contract.
 * @param {string} normalizedDraft Current draft text in the input control.
 * @returns {string | null} Error message to apply, or null when no error change is needed.
 */
export function resolveDraftErrorMessage(messageValidator, normalizedDraft) {
   if (normalizedDraft.length === 0) {
      return ""
   }

   if (normalizedDraft.trim().length === 0) {
      return null
   }

   const validationResult = messageValidator.validateOutgoingMessage(normalizedDraft)
   return validationResult.valid ? "" : validationResult.rejectionReason
}

/**
 * Subscribes the presenter to transport message, connection, and server error channels.
 *
 * @param {object} transport Injected transport abstraction.
 * @param {{
 *   onMessage: (incomingMessage: unknown) => void,
 *   onConnectionChange: (connectionStatus: string) => void,
 *   onServerError: (serverErrorReason: string) => void,
 * }} listeners Presenter event handlers.
 * @returns {Array<() => void>} List of unsubscribe callbacks for cleanup on disposal.
 */
export function subscribePresenterTransport(transport, listeners) {
   return [
      transport.subscribeToMessages(listeners.onMessage),
      transport.subscribeToConnectionChange(listeners.onConnectionChange),
      transport.subscribeToServerErrors(listeners.onServerError),
   ]
}
