/**
 * Logs a structured warning and emits a targeted chat error to the offending client socket.
 * Use-case: Centralizes chat message rejection telemetry and client feedback across policy checks.
 *
 * @param {object} rejectionContext - Rejection details and target ports.
 * @param {{ socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void }} rejectionContext.clientSocket - Target client socket.
 * @param {{ logWarning: (messageText: string, metadata?: Record<string, unknown>) => void }} rejectionContext.loggerPort - Structured logger port.
 * @param {string} rejectionContext.warningMessage - Server warning message for logs.
 * @param {string} rejectionContext.clientErrorMessage - Safe error message sent to the client.
 * @param {Record<string, unknown>} [rejectionContext.metadata={}] - Additional safe log metadata.
 * @returns {void}
 */
export function rejectClientChatMessage({
   clientSocket,
   loggerPort,
   warningMessage,
   clientErrorMessage,
   metadata = {},
}) {
   loggerPort.logWarning(warningMessage, {
      socketIdentifier: clientSocket.socketIdentifier,
      ...metadata,
   })
   clientSocket.emitEvent("chat error", clientErrorMessage)
}

/**
 * Evaluates rate limits and message validation rules before broadcasting a chat payload.
 * Use-case: Keeps policy enforcement modular while preventing spam and invalid payloads from broadcasting.
 *
 * @param {object} pipelineContext - Client payload and injected chat dependencies.
 * @param {{ socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void }} pipelineContext.clientSocket - Emitting client socket abstraction.
 * @param {unknown} pipelineContext.rawPayload - Untrusted message payload from the client.
 * @param {{ broadcastEvent: (eventName: string, payload: unknown) => void }} pipelineContext.transportPort - Transport port for broadcasting.
 * @param {{ logWarning: (messageText: string, metadata?: Record<string, unknown>) => void }} pipelineContext.loggerPort - Structured logger port.
 * @param {{ validateMessage: (rawPayload: unknown) => { isValid: boolean, sanitizedMessage?: string, rejectionReason?: string } }} pipelineContext.messageValidator - Message validation policy.
 * @param {{ consumeEvent: (socketIdentifier: string) => { isAllowed: boolean, remainingEvents: number } }} pipelineContext.rateLimiter - Per-socket rate-limit policy.
 * @returns {void}
 */
export function processIncomingChatMessage({
   clientSocket,
   rawPayload,
   transportPort,
   loggerPort,
   messageValidator,
   rateLimiter,
}) {
   const rateLimitResult = rateLimiter.consumeEvent(clientSocket.socketIdentifier)
   if (!rateLimitResult.isAllowed) {
      rejectClientChatMessage({
         clientSocket,
         loggerPort,
         warningMessage: "Chat message rejected due to rate limit",
         clientErrorMessage: "Rate limit exceeded. Please wait before sending more messages.",
      })
      return
   }

   const validationResult = messageValidator.validateMessage(rawPayload)
   if (!validationResult.isValid) {
      rejectClientChatMessage({
         clientSocket,
         loggerPort,
         warningMessage: "Chat message rejected due to validation failure",
         clientErrorMessage: validationResult.rejectionReason,
         metadata: { rejectionReason: validationResult.rejectionReason },
      })
      return
   }

   transportPort.broadcastEvent("chat message", validationResult.sanitizedMessage)
}
