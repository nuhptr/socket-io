import {
   validateRateLimiterEvaluationInputs,
   validateRateLimiterOptions,
} from "./rate-limiter-validation.model.js"
import {
   DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS,
   DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS,
} from "./server-configuration.model.js"

/**
 * Enforces a per-socket sliding-window event rate limit in memory.
 *
 * Use-case: Protects the chat server from message flooding or denial-of-service spikes
 * by bounding how many events a single socket connection can emit within a rolling window.
 */
export class SlidingWindowRateLimiter {
   /**
    * Initializes a sliding-window rate limiter with event count and window boundaries.
    *
    * Use-case: Instantiated during server composition and injected into the socket presenter
    * under a narrow rate-limiter port contract.
    *
    * @param {{
    *   maximumEvents?: number,
    *   windowMilliseconds?: number,
    *   timestampProvider?: () => number,
    * }} [options={}] - Rate limiter settings and optional deterministic clock provider.
    */
   constructor(options = {}) {
      const {
         maximumEvents = DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS,
         windowMilliseconds = DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS,
         timestampProvider = () => Date.now(),
      } = options

      validateRateLimiterOptions(maximumEvents, windowMilliseconds, timestampProvider)

      this.maximumEvents = maximumEvents
      this.windowMilliseconds = windowMilliseconds
      this.timestampProvider = timestampProvider
      this.eventTimestampsBySocket = new Map()
   }

   /**
    * Evaluates whether a socket is permitted to emit an event at the given timestamp.
    *
    * Use-case: Invoked on every incoming socket message before validation or broadcasting;
    * prunes expired timestamps outside the rolling window and records allowed events.
    *
    * @param {string} socketIdentifier - Unique identifier of the connected client socket.
    * @param {number} [currentTimestamp=this.timestampProvider()] - Current epoch time in ms.
    * @returns {boolean} `true` when the event is within quota; `false` when rate-limited.
    */
   isAllowed(socketIdentifier, currentTimestamp = this.timestampProvider()) {
      if (!validateRateLimiterEvaluationInputs(socketIdentifier, currentTimestamp)) {
         return false
      }

      const windowStartTimestamp = currentTimestamp - this.windowMilliseconds
      const recordedTimestamps = this.eventTimestampsBySocket.get(socketIdentifier) ?? []
      const activeTimestamps = recordedTimestamps.filter(
         (eventTimestamp) => eventTimestamp > windowStartTimestamp,
      )

      if (activeTimestamps.length >= this.maximumEvents) {
         if (activeTimestamps.length > 0) {
            this.eventTimestampsBySocket.set(socketIdentifier, activeTimestamps)
         } else {
            this.eventTimestampsBySocket.delete(socketIdentifier)
         }
         return false
      }

      activeTimestamps.push(currentTimestamp)
      this.eventTimestampsBySocket.set(socketIdentifier, activeTimestamps)
      return true
   }

   /**
    * Removes all stored rate-limit timestamps for a disconnected socket.
    *
    * Use-case: Prevents unbounded memory growth when client sockets disconnect from the server.
    *
    * @param {string} socketIdentifier - Unique identifier of the disconnected client socket.
    * @returns {void}
    */
   clear(socketIdentifier) {
      if (typeof socketIdentifier !== "string" || socketIdentifier.trim().length === 0) {
         return
      }

      this.eventTimestampsBySocket.delete(socketIdentifier)
   }
}
