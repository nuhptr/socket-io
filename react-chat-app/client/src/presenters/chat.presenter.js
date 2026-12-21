/**
 * Coordinates real-time chat interactions between the passive view, transport adapter, and message validator.
 * Contains zero React or DOM dependencies so all presentation logic remains deterministic and unit-testable.
 */
export class ChatPresenter {
   /**
    * Creates a new `ChatPresenter` with explicitly injected MVP dependencies.
    *
    * @param {{
    *   view: {
    *     appendMessage: (incomingMessage: string) => void,
    *     setDraftMessage: (nextDraft: string) => void,
    *     setConnectionStatus: (connectionStatus: string) => void,
    *     setErrorMessage: (errorMessage: string) => void,
    *   },
    *   transport: {
    *     connect: () => void,
    *     disconnect: () => void,
    *     sendMessage: (messageText: string) => void,
    *     subscribeToMessages: (listener: (incomingMessage: unknown) => void) => () => void,
    *     subscribeToConnectionChange: (listener: (connectionStatus: string) => void) => () => void,
    *     subscribeToServerErrors: (listener: (errorReason: string) => void) => () => void,
    *   },
    *   messageValidator: {
    *     validateOutgoingMessage: (rawMessage: unknown) => { valid: boolean, sanitizedMessage: string, rejectionReason: string },
    *     normalizeIncomingMessage?: (rawIncomingMessage: unknown) => string | null,
    *   },
    * }} dependencies Injected view, transport, and validator abstractions.
    */
   constructor({ view, transport, messageValidator }) {
      if (!view || !transport || !messageValidator) {
         throw new TypeError("ChatPresenter requires view, transport, and messageValidator.")
      }

      this.view = view
      this.transport = transport
      this.messageValidator = messageValidator
      this.draftMessage = ""
      this.unsubscribeCallbacks = []
      this.isInitialized = false
   }

   /**
    * Subscribes once to transport events and opens the real-time connection.
    * Eliminates stale listener re-subscription bugs by relying on `view.appendMessage`.
    *
    * @returns {void}
    */
   initialize() {
      if (this.isInitialized) {
         return
      }

      this.isInitialized = true
      this.view.setConnectionStatus("connecting")

      const unsubscribeMessages = this.transport.subscribeToMessages((incomingMessage) => {
         this.handleIncomingMessage(incomingMessage)
      })

      const unsubscribeConnection = this.transport.subscribeToConnectionChange(
         (nextConnectionStatus) => {
            this.handleConnectionChange(nextConnectionStatus)
         },
      )

      const unsubscribeServerErrors = this.transport.subscribeToServerErrors(
         (serverErrorReason) => {
            this.handleServerError(serverErrorReason)
         },
      )

      this.unsubscribeCallbacks = [
         unsubscribeMessages,
         unsubscribeConnection,
         unsubscribeServerErrors,
      ]

      this.transport.connect()
   }

   /**
    * Normalizes an incoming message from the transport and appends it to the passive view.
    *
    * @param {unknown} rawIncomingMessage Raw payload emitted by the chat server.
    * @returns {void}
    */
   handleIncomingMessage(rawIncomingMessage) {
      if (typeof this.messageValidator.normalizeIncomingMessage === "function") {
         const normalizedMessage =
            this.messageValidator.normalizeIncomingMessage(rawIncomingMessage)

         if (normalizedMessage !== null) {
            this.view.appendMessage(normalizedMessage)
         }

         return
      }

      if (typeof rawIncomingMessage === "string" && rawIncomingMessage.trim().length > 0) {
         this.view.appendMessage(rawIncomingMessage.trim())
      }
   }

   /**
    * Updates the passive view whenever the underlying transport connection state changes.
    *
    * @param {string} nextConnectionStatus Current transport status (`"connecting"`, `"connected"`, `"disconnected"`, or `"error"`).
    * @returns {void}
    */
   handleConnectionChange(nextConnectionStatus) {
      this.view.setConnectionStatus(nextConnectionStatus)
   }

   /**
    * Surfaces server-side validation or rate-limit errors to the passive view.
    *
    * @param {string} serverErrorReason Error description sent by the server.
    * @returns {void}
    */
   handleServerError(serverErrorReason) {
      this.view.setErrorMessage(serverErrorReason)
   }

   /**
    * Updates the controlled draft message and clears stale validation errors on valid input.
    *
    * @param {string} nextDraft Updated draft string from the chat input control.
    * @returns {void}
    */
   handleDraftChange(nextDraft) {
      const normalizedDraft = typeof nextDraft === "string" ? nextDraft : ""
      this.draftMessage = normalizedDraft
      this.view.setDraftMessage(normalizedDraft)

      if (normalizedDraft.length === 0) {
         this.view.setErrorMessage("")
         return
      }

      if (normalizedDraft.trim().length > 0) {
         const validationResult = this.messageValidator.validateOutgoingMessage(normalizedDraft)

         if (validationResult.valid) {
            this.view.setErrorMessage("")
         } else {
            this.view.setErrorMessage(validationResult.rejectionReason)
         }
      }
   }

   /**
    * Validates the current draft message and emits it through the transport when valid.
    * Surfaces validation failures to the view without clearing the user's draft.
    *
    * @returns {boolean} True when the message passed validation and was sent; otherwise false.
    */
   handleSendMessage() {
      const validationResult = this.messageValidator.validateOutgoingMessage(this.draftMessage)

      if (!validationResult.valid) {
         this.view.setErrorMessage(validationResult.rejectionReason)
         return false
      }

      this.view.setErrorMessage("")
      this.transport.sendMessage(validationResult.sanitizedMessage)
      this.draftMessage = ""
      this.view.setDraftMessage("")
      return true
   }

   /**
    * Detaches all registered transport listeners and closes the active connection.
    *
    * @returns {void}
    */
   dispose() {
      for (const unsubscribeCallback of this.unsubscribeCallbacks) {
         if (typeof unsubscribeCallback === "function") {
            unsubscribeCallback()
         }
      }

      this.unsubscribeCallbacks = []
      this.transport.disconnect()
      this.isInitialized = false
   }
}

/**
 * Factory helper for instantiating a configured `ChatPresenter`.
 *
 * @param {{
 *   view: object,
 *   transport: object,
 *   messageValidator: object,
 * }} dependencies Injected MVP dependencies.
 * @returns {ChatPresenter} Configured presenter instance.
 */
export function createChatPresenter(dependencies) {
   return new ChatPresenter(dependencies)
}
