import { describe, expect, test } from "bun:test"
import { SlidingWindowRateLimiter } from "../models/sliding-window-rate-limiter.model.js"

describe("SlidingWindowRateLimiter", () => {
   test("validates constructor parameters", () => {
      expect(() => new SlidingWindowRateLimiter({ maximumEvents: 0 })).toThrow(
         "Invalid maximumEvents",
      )
      expect(() => new SlidingWindowRateLimiter({ windowMilliseconds: 0 })).toThrow(
         "Invalid windowMilliseconds",
      )
      expect(() => new SlidingWindowRateLimiter({ timestampProvider: "clock" })).toThrow(
         "Invalid timestampProvider",
      )
   })

   test("allows events up to maximumEvents within the sliding window and blocks excess", () => {
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents: 3,
         windowMilliseconds: 1000,
      })

      expect(rateLimiter.isAllowed("socket-alpha", 100)).toBe(true)
      expect(rateLimiter.isAllowed("socket-alpha", 200)).toBe(true)
      expect(rateLimiter.isAllowed("socket-alpha", 300)).toBe(true)
      expect(rateLimiter.isAllowed("socket-alpha", 400)).toBe(false)
   })

   test("tracks rate limits independently per socket identifier", () => {
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents: 1,
         windowMilliseconds: 1000,
      })

      expect(rateLimiter.isAllowed("socket-one", 100)).toBe(true)
      expect(rateLimiter.isAllowed("socket-one", 200)).toBe(false)
      expect(rateLimiter.isAllowed("socket-two", 200)).toBe(true)
   })

   test("permits new events once older timestamps slide outside the window", () => {
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents: 2,
         windowMilliseconds: 1000,
      })

      expect(rateLimiter.isAllowed("socket-alpha", 1000)).toBe(true)
      expect(rateLimiter.isAllowed("socket-alpha", 1500)).toBe(true)
      expect(rateLimiter.isAllowed("socket-alpha", 1900)).toBe(false)
      expect(rateLimiter.isAllowed("socket-alpha", 2000)).toBe(true)
      expect(rateLimiter.isAllowed("socket-alpha", 2100)).toBe(false)
      expect(rateLimiter.isAllowed("socket-alpha", 2500)).toBe(true)
   })

   test("clears recorded timestamps when a socket disconnects", () => {
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents: 1,
         windowMilliseconds: 10000,
      })

      expect(rateLimiter.isAllowed("socket-alpha", 1000)).toBe(true)
      expect(rateLimiter.isAllowed("socket-alpha", 1001)).toBe(false)

      rateLimiter.clear("socket-alpha")

      expect(rateLimiter.isAllowed("socket-alpha", 1002)).toBe(true)
   })

   test("rejects invalid socket identifiers safely", () => {
      const rateLimiter = new SlidingWindowRateLimiter({
         maximumEvents: 5,
         windowMilliseconds: 1000,
      })

      expect(rateLimiter.isAllowed("", 1000)).toBe(false)
      expect(rateLimiter.isAllowed(null, 1000)).toBe(false)
   })
})
