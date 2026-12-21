/**
 * Enforces a per-socket sliding window rate limit in the domain model layer.
 * Use-case: Protects the real-time chat server from rapid message flooding by a single client socket.
 */
export class SlidingWindowRateLimiter {
   /**
    * Creates a SlidingWindowRateLimiter with configurable quota, window duration, and clock source.
    * Use-case: Supports deterministic unit testing by allowing clock injection while defaulting to Date.now.
    *
    * @param {object} options - Rate limiter configuration.
    * @param {number} options.maximumEvents - Maximum events permitted within the sliding window.
    * @param {number} options.windowMilliseconds - Sliding window duration in milliseconds.
    * @param {() => number} [options.nowProvider=() => Date.now()] - Timestamp provider in milliseconds.
    */
   constructor({ maximumEvents, windowMilliseconds, nowProvider = () => Date.now() }) {
      if (!Number.isInteger(maximumEvents) || maximumEvents < 1) {
         throw new RangeError("maximumEvents must be a positive integer")
      }
      if (!Number.isInteger(windowMilliseconds) || windowMilliseconds < 1) {
         throw new RangeError("windowMilliseconds must be a positive integer")
      }
      if (typeof nowProvider !== "function") {
         throw new TypeError("nowProvider must be a function")
      }

      this.maximumEvents = maximumEvents
      this.windowMilliseconds = windowMilliseconds
      this.nowProvider = nowProvider
      this.clientTimestampsByIdentifier = new Map()
   }

   /**
    * Attempts to consume one event quota unit for the specified socket identifier.
    * Use-case: Evaluates whether an incoming socket event should be processed or rate-limited.
    *
    * @param {string} socketIdentifier - Unique identifier of the emitting socket.
    * @returns {{ isAllowed: boolean, remainingEvents: number }} Rate-limit evaluation result.
    */
   consumeEvent(socketIdentifier) {
      if (typeof socketIdentifier !== "string" || socketIdentifier.length === 0) {
         throw new TypeError("socketIdentifier must be a non-empty string")
      }

      const currentTimestamp = this.nowProvider()
      const windowStartTimestamp = currentTimestamp - this.windowMilliseconds
      const previousTimestamps = this.clientTimestampsByIdentifier.get(socketIdentifier) ?? []
      const activeTimestamps = previousTimestamps.filter(
         (eventTimestamp) => eventTimestamp > windowStartTimestamp,
      )

      if (activeTimestamps.length >= this.maximumEvents) {
         this.clientTimestampsByIdentifier.set(socketIdentifier, activeTimestamps)
         return {
            isAllowed: false,
            remainingEvents: 0,
         }
      }

      activeTimestamps.push(currentTimestamp)
      this.clientTimestampsByIdentifier.set(socketIdentifier, activeTimestamps)

      return {
         isAllowed: true,
         remainingEvents: this.maximumEvents - activeTimestamps.length,
      }
   }

   /**
    * Removes stored event timestamps for a disconnected socket identifier.
    * Use-case: Prevents unbounded memory growth when clients disconnect from the chat server.
    *
    * @param {string} socketIdentifier - Unique identifier of the disconnected socket.
    * @returns {void}
    */
   clearClient(socketIdentifier) {
      this.clientTimestampsByIdentifier.delete(socketIdentifier)
   }
}
