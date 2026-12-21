import {
   assertPresenterDependencies,
   resolveDraftErrorMessage,
   resolveNormalizedIncomingMessage,
   subscribePresenterTransport,
} from "./chat-presenter-guards.js"

/**
 * Coordinates real-time chat interactions between the passive view, transport, and validator.
 * Contains zero React or DOM dependencies so presentation logic remains deterministic and testable.
 */
export class ChatPresenter {
   /** Injects required view, transport, and validator abstractions. */
   constructor(dependencies) {
      assertPresenterDependencies(dependencies ?? {})
      this.view = dependencies.view
      this.transport = dependencies.transport
      this.messageValidator = dependencies.messageValidator
      this.draftMessage = ""
      this.unsubscribeCallbacks = []
      this.isInitialized = false
   }

   /** Subscribes once to transport channels and opens the real-time connection. */
   initialize() {
      if (this.isInitialized) return
      this.isInitialized = true
      this.view.setConnectionStatus("connecting")
      this.unsubscribeCallbacks = subscribePresenterTransport(this.transport, {
         onMessage: (incomingMessage) => this.handleIncomingMessage(incomingMessage),
         onConnectionChange: (nextConnectionStatus) =>
            this.handleConnectionChange(nextConnectionStatus),
         onServerError: (serverErrorReason) => this.handleServerError(serverErrorReason),
      })
      this.transport.connect()
   }

   /** Normalizes an incoming message payload and appends it to the passive view. */
   handleIncomingMessage(rawIncomingMessage) {
      const normalizedMessage = resolveNormalizedIncomingMessage(
         this.messageValidator,
         rawIncomingMessage,
      )
      if (normalizedMessage !== null) this.view.appendMessage(normalizedMessage)
   }

   /** Propagates transport connection state changes to the passive view. */
   handleConnectionChange(nextConnectionStatus) {
      this.view.setConnectionStatus(nextConnectionStatus)
   }

   /** Surfaces server-side validation or rate-limit errors to the passive view. */
   handleServerError(serverErrorReason) {
      this.view.setErrorMessage(serverErrorReason)
   }

   /** Updates the controlled draft message and clears stale errors on valid input. */
   handleDraftChange(nextDraft) {
      const normalizedDraft = typeof nextDraft === "string" ? nextDraft : ""
      this.draftMessage = normalizedDraft
      this.view.setDraftMessage(normalizedDraft)
      const nextErrorMessage = resolveDraftErrorMessage(this.messageValidator, normalizedDraft)
      if (nextErrorMessage !== null) this.view.setErrorMessage(nextErrorMessage)
   }

   /** Validates the current draft and emits it via transport, surfacing errors if invalid. */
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

   /** Detaches all transport listeners and disconnects the underlying socket. */
   dispose() {
      for (const unsubscribeCallback of this.unsubscribeCallbacks) {
         if (typeof unsubscribeCallback === "function") unsubscribeCallback()
      }
      this.unsubscribeCallbacks = []
      this.transport.disconnect()
      this.isInitialized = false
   }
}
