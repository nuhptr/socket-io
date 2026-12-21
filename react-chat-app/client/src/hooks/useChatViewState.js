import { useMemo, useState } from "react"

/**
 * Manages React state for the passive chat view and exposes a stable presenter view contract.
 * Uses functional state updates for message appending so transport listeners never read stale state.
 *
 * @returns {{
 *   messages: string[],
 *   draftMessage: string,
 *   connectionStatus: string,
 *   errorMessage: string,
 *   passiveView: {
 *     appendMessage: (incomingMessage: string) => void,
 *     setDraftMessage: (nextDraft: string) => void,
 *     setConnectionStatus: (nextConnectionStatus: string) => void,
 *     setErrorMessage: (nextErrorMessage: string) => void,
 *   },
 * }} Observable React state and imperative passive view adapter for `ChatPresenter`.
 */
export function useChatViewState() {
   const [messages, setMessages] = useState([])
   const [draftMessage, setDraftMessage] = useState("")
   const [connectionStatus, setConnectionStatus] = useState("disconnected")
   const [errorMessage, setErrorMessage] = useState("")

   const passiveView = useMemo(
      () => ({
         /**
          * Appends a received message using a functional state updater to prevent stale closures.
          *
          * @param {string} incomingMessage Normalized message received from the server.
          * @returns {void}
          */
         appendMessage(incomingMessage) {
            setMessages((previousMessages) => [...previousMessages, incomingMessage])
         },

         /**
          * Updates the controlled draft text in React state.
          *
          * @param {string} nextDraft Updated draft string.
          * @returns {void}
          */
         setDraftMessage(nextDraft) {
            setDraftMessage(nextDraft)
         },

         /**
          * Updates the displayed Socket.IO connection status.
          *
          * @param {string} nextConnectionStatus Current transport status.
          * @returns {void}
          */
         setConnectionStatus(nextConnectionStatus) {
            setConnectionStatus(nextConnectionStatus)
         },

         /**
          * Updates the validation or server error banner text.
          *
          * @param {string} nextErrorMessage Active error text or empty string to clear.
          * @returns {void}
          */
         setErrorMessage(nextErrorMessage) {
            setErrorMessage(nextErrorMessage)
         },
      }),
      [],
   )

   return {
      messages,
      draftMessage,
      connectionStatus,
      errorMessage,
      passiveView,
   }
}
