/**
 * Builds a fake Socket.IO client factory to verify transport wiring and cleanup without network I/O.
 *
 * @returns {{ socketFactory: Function, state: object, triggerServerEvent: Function }} Fake factory.
 */
export function createFakeSocketHarness() {
   const listenersByEvent = new Map()
   const state = {
      serverAddress: null,
      socketOptions: null,
      connectCalls: 0,
      disconnectCalls: 0,
      emittedEvents: [],
   }

   const fakeSocket = {
      connect: () => {
         state.connectCalls += 1
      },
      disconnect: () => {
         state.disconnectCalls += 1
      },
      emit: (eventName, payload) => {
         state.emittedEvents.push({ eventName, payload })
      },
      on: (eventName, listener) => {
         const eventListeners = listenersByEvent.get(eventName) ?? new Set()
         eventListeners.add(listener)
         listenersByEvent.set(eventName, eventListeners)
      },
      off: (eventName, listener) => {
         listenersByEvent.get(eventName)?.delete(listener)
      },
   }

   /** Creates and records the fake socket instance. */
   const socketFactory = (serverAddress, socketOptions) => {
      state.serverAddress = serverAddress
      state.socketOptions = socketOptions
      return fakeSocket
   }

   /** Simulates an inbound socket event from the server. */
   const triggerServerEvent = (eventName, payload) => {
      for (const listener of listenersByEvent.get(eventName) ?? []) listener(payload)
   }

   return { socketFactory, state, triggerServerEvent }
}
