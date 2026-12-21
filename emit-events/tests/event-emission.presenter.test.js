import { describe, expect, it } from "bun:test"
import { EventEmissionPresenter } from "../presenters/event-emission.presenter.js"

describe("EventEmissionPresenter", () => {
   /**
    * Verifies constructor validation rejects missing ports or empty welcome messages.
    * Use-case: Prevents partially initialized presenters from running in production.
    */
   it("throws when required ports or welcomeMessage are invalid", () => {
      expect(() => new EventEmissionPresenter({})).toThrow(TypeError)
      expect(
         () =>
            new EventEmissionPresenter({
               transportPort: { onConnection() {} },
               loggerPort: { logInformation() {} },
               welcomeMessage: "   ",
            }),
      ).toThrow(TypeError)
   })

   /**
    * Verifies welcome event emission on connection and disconnect logging via mock ports.
    * Use-case: Confirms server-to-client custom event behavior without launching a real socket server.
    */
   it("emits welcome message on connection and logs lifecycle transitions", () => {
      let registeredConnectionHandler = null
      const emittedEvents = []
      const loggedEntries = []
      const socketEventListeners = new Map()

      const mockTransportPort = {
         onConnection(connectionHandler) {
            registeredConnectionHandler = connectionHandler
         },
      }
      const mockLoggerPort = {
         logInformation(messageText, metadata) {
            loggedEntries.push({ messageText, metadata })
         },
      }

      const eventEmissionPresenter = new EventEmissionPresenter({
         transportPort: mockTransportPort,
         loggerPort: mockLoggerPort,
         welcomeMessage: "Welcome to the server!",
      })
      eventEmissionPresenter.registerHandlers()

      registeredConnectionHandler({
         socketIdentifier: "socket-emit-1",
         emitEvent(eventName, payload) {
            emittedEvents.push({ eventName, payload })
         },
         onEvent(eventName, eventHandler) {
            socketEventListeners.set(eventName, eventHandler)
         },
      })

      expect(emittedEvents).toEqual([
         {
            eventName: "message",
            payload: "Welcome to the server!",
         },
      ])

      socketEventListeners.get("disconnect")("transport close")

      expect(loggedEntries).toEqual([
         {
            messageText: "User connected to server",
            metadata: { socketIdentifier: "socket-emit-1" },
         },
         {
            messageText: "User disconnected from server",
            metadata: {
               socketIdentifier: "socket-emit-1",
               disconnectReason: "transport close",
            },
         },
      ])
   })
})
