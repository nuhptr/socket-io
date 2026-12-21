import { describe, expect, it } from "bun:test"
import { ChatMessageValidator } from "../models/chat-message.model.js"
import { SlidingWindowRateLimiter } from "../models/sliding-window-rate-limiter.model.js"
import { ChatPresenter } from "../presenters/chat.presenter.js"

describe("ChatPresenter", () => {
   /**
    * Builds a mock presenter test harness with controllable transport, logger, validator, and rate limiter.
    * Use-case: Avoids duplicating mock setup across presenter behavior test cases.
    *
    * @param {object} [options={}] - Optional overrides for message length and rate limit quota.
    * @returns {object} Harness exposing presenter, recorded broadcasts, logs, and connection trigger.
    */
   function createChatPresenterHarness({ maximumLength = 100, maximumEvents = 2 } = {}) {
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

      const messageValidator = new ChatMessageValidator({ maximumLength })
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents,
         windowMilliseconds: 10000,
         nowProvider: () => 5000,
      })

      const chatPresenter = new ChatPresenter({
         transportPort: mockTransportPort,
         loggerPort: mockLoggerPort,
         messageValidator,
         rateLimiter,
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

      return {
         broadcastEvents,
         infoLogs,
         warningLogs,
         rateLimiter,
         connectClient,
      }
   }

   /**
    * Verifies valid chat messages are sanitized and broadcast to all connected clients.
    * Use-case: Confirms happy-path message delivery through ChatPresenter.
    */
   it("broadcasts sanitized valid chat messages", () => {
      const harness = createChatPresenterHarness()
      const clientHandle = harness.connectClient("socket-chat-1")

      clientHandle.triggerEvent("chat message", "  Hello team!  ")

      expect(harness.broadcastEvents).toEqual([
         {
            eventName: "chat message",
            payload: "Hello team!",
         },
      ])
      expect(clientHandle.emittedEvents).toEqual([])
   })

   /**
    * Verifies invalid messages are rejected without broadcasting and notify only the sender.
    * Use-case: Prevents blank or oversized payloads from disrupting the chat room.
    */
   it("rejects invalid messages and emits a targeted chat error", () => {
      const harness = createChatPresenterHarness({ maximumLength: 5 })
      const clientHandle = harness.connectClient("socket-chat-2")

      clientHandle.triggerEvent("chat message", "   ")
      clientHandle.triggerEvent("chat message", "123456")

      expect(harness.broadcastEvents).toEqual([])
      expect(clientHandle.emittedEvents).toEqual([
         {
            eventName: "chat error",
            payload: "Chat message cannot be empty",
         },
         {
            eventName: "chat error",
            payload: "Chat message exceeds maximum length of 5 characters",
         },
      ])
      expect(harness.warningLogs.length).toBe(2)
   })

   /**
    * Verifies rate-limited sockets are blocked from broadcasting and cleaned up on disconnect.
    * Use-case: Protects chat broadcasts from rapid spam bursts and frees memory when clients leave.
    */
   it("rejects rate-limited messages and clears client state on disconnect", () => {
      const harness = createChatPresenterHarness({ maximumEvents: 1 })
      const clientHandle = harness.connectClient("socket-chat-3")

      clientHandle.triggerEvent("chat message", "First message")
      clientHandle.triggerEvent("chat message", "Second message")

      expect(harness.broadcastEvents).toEqual([
         {
            eventName: "chat message",
            payload: "First message",
         },
      ])
      expect(clientHandle.emittedEvents).toEqual([
         {
            eventName: "chat error",
            payload: "Rate limit exceeded. Please wait before sending more messages.",
         },
      ])

      clientHandle.triggerEvent("disconnect", "client namespace disconnect")
      expect(harness.infoLogs[harness.infoLogs.length - 1]).toEqual({
         messageText: "User disconnected from chat",
         metadata: {
            socketIdentifier: "socket-chat-3",
            disconnectReason: "client namespace disconnect",
         },
      })
   })
})
