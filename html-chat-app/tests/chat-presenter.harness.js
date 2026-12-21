import { ChatMessageValidator } from "../models/chat-message.model.js"
import { SlidingWindowRateLimiter } from "../models/sliding-window-rate-limiter.model.js"
import { ChatPresenter } from "../presenters/chat.presenter.js"

/**
 * Builds a mock presenter test harness with controllable transport, logger, validator, and rate limiter.
 * Use-case: Avoids duplicating mock setup across presenter behavior test cases.
 *
 * @param {object} [options={}] - Optional overrides for message length and rate limit quota.
 * @returns {object} Harness exposing recorded broadcasts, logs, and connection trigger.
 */
export function createChatPresenterHarness({ maximumLength = 100, maximumEvents = 2 } = {}) {
   let registeredConnectionHandler = null
   const broadcastEvents = []
   const infoLogs = []
   const warningLogs = []

   const mockTransportPort = {
      onConnection(connectionHandler) {
         registeredConnectionHandler = connectionHandler
      },
      broadcastEvent(eventName, payload) {
         broadcastEvents.push({ eventName, payload })
      },
   }

   const mockLoggerPort = {
      logInformation(messageText, metadata) {
         infoLogs.push({ messageText, metadata })
      },
      logWarning(messageText, metadata) {
         warningLogs.push({ messageText, metadata })
      },
   }

   const chatPresenter = new ChatPresenter({
      transportPort: mockTransportPort,
      loggerPort: mockLoggerPort,
      messageValidator: new ChatMessageValidator({ maximumLength }),
      rateLimiter: new SlidingWindowRateLimiter({
         maximumEvents,
         windowMilliseconds: 10000,
         nowProvider: () => 5000,
      }),
   })
   chatPresenter.registerHandlers()

   /**
    * Simulates a new client socket connecting to the presenter.
    * Use-case: Captures emitted private events and exposes event triggers for tests.
    *
    * @param {string} socketIdentifier - Simulated socket identifier.
    * @returns {{ emittedEvents: Array<{ eventName: string, payload: unknown }>, triggerEvent: (eventName: string, payload?: unknown) => void }} Simulated socket controls.
    */
   function connectClient(socketIdentifier) {
      const eventHandlers = new Map()
      const emittedEvents = []

      registeredConnectionHandler({
         socketIdentifier,
         emitEvent(eventName, payload) {
            emittedEvents.push({ eventName, payload })
         },
         onEvent(eventName, eventHandler) {
            eventHandlers.set(eventName, eventHandler)
         },
      })

      return {
         emittedEvents,
         triggerEvent(eventName, payload) {
            const handler = eventHandlers.get(eventName)
            if (handler) {
               handler(payload)
            }
         },
      }
   }

   return { broadcastEvents, infoLogs, warningLogs, connectClient }
}
