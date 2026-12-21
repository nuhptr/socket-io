const messageForm = document.getElementById("form")
const messageInput = document.getElementById("input")
const messageList = document.getElementById("messages")
const errorStatusElement = document.getElementById("chat-error")
const socketClient = window.io()

/**
 * Displays or clears a passive error notice using textContent after type verification.
 * Use-case: Communicates validation or rate-limit feedback without HTML injection or type coercion risks.
 *
 * @param {unknown} errorText - Error notice text to show to the user.
 * @returns {void}
 */
function renderErrorNotice(errorText) {
   if (errorStatusElement && typeof errorText === "string") {
      errorStatusElement.textContent = errorText
   }
}

/**
 * Appends a validated chat message into the DOM list using textContent.
 * Use-case: Prevents cross-site scripting (XSS) when rendering user-submitted messages.
 *
 * @param {string} chatMessage - Sanitized message broadcast from the server.
 * @returns {void}
 */
function appendChatMessage(chatMessage) {
   if (!messageList || typeof chatMessage !== "string") {
      return
   }

   const listItem = document.createElement("li")
   listItem.textContent = chatMessage
   messageList.appendChild(listItem)
}

/**
 * Handles chat form submissions and emits trimmed non-empty messages to the server.
 * Use-case: Captures user input cleanly without reloading the page.
 *
 * @param {SubmitEvent} submitEvent - Form submission event.
 * @returns {void}
 */
function handleChatFormSubmit(submitEvent) {
   submitEvent.preventDefault()

   if (!messageInput) {
      return
   }

   const trimmedMessage = messageInput.value.trim()
   if (trimmedMessage.length === 0) {
      return
   }

   renderErrorNotice("")
   socketClient.emit("chat message", trimmedMessage)
   messageInput.value = ""
}

/**
 * Handles incoming 'chat message' broadcasts from the Socket.IO server.
 * Use-case: Renders broadcast chat text in the passive DOM list.
 *
 * @param {string} chatMessage - Broadcast chat message payload.
 * @returns {void}
 */
function handleIncomingChatMessage(chatMessage) {
   appendChatMessage(chatMessage)
}

/**
 * Handles server-side validation or rate-limit 'chat error' notices.
 * Use-case: Informs the sender when a submitted message was rejected.
 *
 * @param {unknown} errorMessage - Rejection explanation sent by ChatPresenter.
 * @returns {void}
 */
function handleChatError(errorMessage) {
   renderErrorNotice(errorMessage)
}

if (messageForm) {
   messageForm.addEventListener("submit", handleChatFormSubmit)
}

socketClient.on("chat message", handleIncomingChatMessage)
socketClient.on("chat error", handleChatError)
