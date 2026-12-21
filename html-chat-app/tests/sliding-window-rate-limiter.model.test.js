import { describe, expect, it } from "bun:test"
import { SlidingWindowRateLimiter } from "../models/sliding-window-rate-limiter.model.js"

describe("SlidingWindowRateLimiter", () => {
   /**
    * Verifies quota enforcement and window expiration using an injected deterministic clock.
    * Use-case: Ensures clients are throttled within the active window and recover once timestamps expire.
    */
   it("enforces maximum events within the sliding window and recovers after expiration", () => {
      let currentTimeMs = 1000
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents: 2,
         windowMilliseconds: 5000,
         nowProvider: () => currentTimeMs,
      })

      expect(rateLimiter.consumeEvent("socket-1")).toEqual({
         isAllowed: true,
         remainingEvents: 1,
      })

      currentTimeMs = 2000
      expect(rateLimiter.consumeEvent("socket-1")).toEqual({
         isAllowed: true,
         remainingEvents: 0,
      })

      currentTimeMs = 3000
      expect(rateLimiter.consumeEvent("socket-1")).toEqual({
         isAllowed: false,
         remainingEvents: 0,
      })

      currentTimeMs = 6001
      expect(rateLimiter.consumeEvent("socket-1")).toEqual({
         isAllowed: true,
         remainingEvents: 0,
      })

      currentTimeMs = 12000
      expect(rateLimiter.consumeEvent("socket-1")).toEqual({
         isAllowed: true,
         remainingEvents: 1,
      })
   })

   /**
    * Verifies per-socket isolation and cleanup on client disconnect.
    * Use-case: Ensures one noisy socket does not block others and disconnected state is released.
    */
   it("isolates quotas per socket and clears client history on disconnect", () => {
      let currentTimeMs = 1000
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents: 1,
         windowMilliseconds: 5000,
         nowProvider: () => currentTimeMs,
      })

      expect(rateLimiter.consumeEvent("socket-alpha").isAllowed).toBe(true)
      expect(rateLimiter.consumeEvent("socket-alpha").isAllowed).toBe(false)
      expect(rateLimiter.consumeEvent("socket-beta").isAllowed).toBe(true)

      rateLimiter.clearClient("socket-alpha")
      expect(rateLimiter.consumeEvent("socket-alpha").isAllowed).toBe(true)
   })
})
