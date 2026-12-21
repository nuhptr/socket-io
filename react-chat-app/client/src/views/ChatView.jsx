/**
 * Passive React view rendering the chat header, connection status, message form, and message log.
 * Delegates all state mutations and transport side effects to the presenter via injected callbacks.
 *
 * @param {{
 *   messages: string[],
 *   draftMessage: string,
 *   connectionStatus: string,
 *   errorMessage: string,
 *   onDraftChange: (nextDraft: string) => void,
 *   onSendMessage: () => void,
 * }} viewProperties Passive view props supplied by the composition root.
 * @returns {JSX.Element} Accessible chat interface rendered using XSS-safe JSX interpolation.
 */
export function ChatView({
   messages,
   draftMessage,
   connectionStatus,
   errorMessage,
   onDraftChange,
   onSendMessage,
}) {
   /**
    * Prevents native browser page reload on form submission and triggers presenter message dispatch.
    *
    * @param {React.FormEvent<HTMLFormElement>} submitEvent Form submission event.
    * @returns {void}
    */
   const handleFormSubmit = (submitEvent) => {
      submitEvent.preventDefault()
      onSendMessage()
   }

   /**
    * Forwards controlled input changes to the presenter without performing local validation.
    *
    * @param {React.ChangeEvent<HTMLInputElement>} changeEvent Input change event.
    * @returns {void}
    */
   const handleDraftInputChange = (changeEvent) => {
      onDraftChange(changeEvent.target.value)
   }

   return (
      <main className="chat-container">
         <header className="chat-header">
            <h1>Simple Chat App</h1>
            <p className="chat-status" role="status" aria-live="polite">
               Status: {connectionStatus}
            </p>
         </header>

         <form className="chat-form" onSubmit={handleFormSubmit} noValidate>
            <label className="chat-label" htmlFor="chat-message-input">
               Message
            </label>
            <div className="chat-input-row">
               <input
                  id="chat-message-input"
                  className="chat-input"
                  type="text"
                  value={draftMessage}
                  onChange={handleDraftInputChange}
                  placeholder="Type your message..."
                  autoComplete="off"
               />
               <button className="chat-submit-button" type="submit">
                  Send
               </button>
            </div>
            {errorMessage ? (
               <p className="chat-error" role="alert">
                  {errorMessage}
               </p>
            ) : null}
         </form>

         <section className="chat-log-section" aria-label="Chat messages">
            {messages.length === 0 ? (
               <p className="chat-empty-state">No messages yet. Start the conversation.</p>
            ) : (
               <ul className="chat-message-list" aria-live="polite">
                  {messages.map((chatMessage, messageIndex) => (
                     <li className="chat-message-item" key={`${messageIndex}-${chatMessage}`}>
                        {chatMessage}
                     </li>
                  ))}
               </ul>
            )}
         </section>
      </main>
   )
}

export default ChatView
