import { useCallback, useEffect, useRef, useState } from "react"
import { createSocketTransport } from "./adapters/socket-transport.adapter.js"
import { createChatConfiguration } from "./models/chat-configuration.model.js"
import { createChatMessageValidator } from "./models/chat-message.model.js"
import { ChatPresenter } from "./presenters/chat.presenter.js"
import { ChatView } from "./views/ChatView.jsx"

/**
 * Thin composition root wiring React state to the passive `ChatView` contract and `ChatPresenter`.
 * Instantiates configuration, validator, and Socket.IO transport dependencies once on mount.
 *
 * @returns {JSX.Element} Mounted chat application view.
 */
export function App() {
   const [messages, setMessages] = useState([])
   const [draftMessage, setDraftMessage] = useState("")
   const [connectionStatus, setConnectionStatus] = useState("disconnected")
   const [errorMessage, setErrorMessage] = useState("")
   const presenterReference = useRef(null)

   useEffect(() => {
      const passiveView = {
         /**
          * Appends a received message using a functional state update to avoid stale closures.
          *
          * @param {string} incomingMessage Normalized message received from the server.
          * @returns {void}
          */
         appendMessage(incomingMessage) {
            setMessages((previousMessages) => [...previousMessages, incomingMessage])
         },

         /**
          * Synchronizes the controlled draft input state in React.
          *
          * @param {string} nextDraft Updated draft string.
          * @returns {void}
          */
         setDraftMessage(nextDraft) {
            setDraftMessage(nextDraft)
         },

         /**
          * Updates the displayed connection status string.
          *
          * @param {string} nextConnectionStatus Current socket connection state.
          * @returns {void}
          */
         setConnectionStatus(nextConnectionStatus) {
            setConnectionStatus(nextConnectionStatus)
         },

         /**
          * Updates the active validation or server error banner text.
          *
          * @param {string} nextErrorMessage Error description or empty string to clear.
          * @returns {void}
          */
         setErrorMessage(nextErrorMessage) {
            setErrorMessage(nextErrorMessage)
         },
      }

      const chatConfiguration = createChatConfiguration()
      const socketTransport = createSocketTransport({
         serverAddress: chatConfiguration.socketServerAddress,
      })
      const messageValidator = createChatMessageValidator(chatConfiguration.maximumMessageLength)
      const chatPresenter = new ChatPresenter({
         view: passiveView,
         transport: socketTransport,
         messageValidator,
      })

      presenterReference.current = chatPresenter
      chatPresenter.initialize()

      return () => {
         chatPresenter.dispose()
         presenterReference.current = null
      }
   }, [])

   /**
    * Forwards draft edits from `ChatView` to the active `ChatPresenter` instance.
    *
    * @param {string} nextDraft Updated draft input text.
    * @returns {void}
    */
   const handleDraftChange = useCallback((nextDraft) => {
      presenterReference.current?.handleDraftChange(nextDraft)
   }, [])

   /**
    * Forwards form submission from `ChatView` to the active `ChatPresenter` instance.
    *
    * @returns {void}
    */
   const handleSendMessage = useCallback(() => {
      presenterReference.current?.handleSendMessage()
   }, [])

   return (
      <ChatView
         messages={messages}
         draftMessage={draftMessage}
         connectionStatus={connectionStatus}
         errorMessage={errorMessage}
         onDraftChange={handleDraftChange}
         onSendMessage={handleSendMessage}
      />
   )
}

export default App
