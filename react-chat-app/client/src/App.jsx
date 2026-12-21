import { useCallback, useEffect, useRef } from "react"
import { createSocketTransport } from "./adapters/socket-transport.adapter.js"
import { useChatViewState } from "./hooks/useChatViewState.js"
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
   const { messages, draftMessage, connectionStatus, errorMessage, passiveView } =
      useChatViewState()
   const presenterReference = useRef(null)

   useEffect(() => {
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
   }, [passiveView])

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
