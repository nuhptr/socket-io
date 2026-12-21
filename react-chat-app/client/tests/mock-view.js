/**
 * Creates an in-memory mock passive view that records all presenter-driven updates.
 *
 * @returns {{ view: object, state: object }} Mock view contract and observable state snapshot.
 */
export function createMockView() {
   const state = {
      messages: [],
      draftMessage: "",
      connectionStatus: "disconnected",
      errorMessage: "",
      errorHistory: [],
   }

   const view = {
      /**
       * Appends an incoming message to the recorded message list.
       *
       * @param {string} incomingMessage Normalized message string.
       * @returns {void}
       */
      appendMessage(incomingMessage) {
         state.messages.push(incomingMessage)
      },

      /**
       * Records updates to the controlled draft input value.
       *
       * @param {string} nextDraft Updated draft string.
       * @returns {void}
       */
      setDraftMessage(nextDraft) {
         state.draftMessage = nextDraft
      },

      /**
       * Records updates to the transport connection state.
       *
       * @param {string} nextConnectionStatus Current connection status.
       * @returns {void}
       */
      setConnectionStatus(nextConnectionStatus) {
         state.connectionStatus = nextConnectionStatus
      },

      /**
       * Records validation and server error messages displayed to the user.
       *
       * @param {string} nextErrorMessage Active error text or empty string.
       * @returns {void}
       */
      setErrorMessage(nextErrorMessage) {
         state.errorMessage = nextErrorMessage
         state.errorHistory.push(nextErrorMessage)
      },
   }

   return { view, state }
}
