import { describe, expect, it } from "bun:test"
import { ChatMessageValidator } from "../models/chat-message.model.js"

describe("ChatMessageValidator", () => {
   /**
    * Verifies non-positive maximumLength values are rejected at construction time.
    * Use-case: Prevents misconfigured validators from accepting zero-length limits.
    */
   it("throws when maximumLength is not a positive integer", () => {
      expect(() => new ChatMessageValidator({ maximumLength: 0 })).toThrow(RangeError)
      expect(() => new ChatMessageValidator({ maximumLength: -5 })).toThrow(RangeError)
   })

   /**
    * Verifies valid strings are trimmed and accepted.
    * Use-case: Normalizes leading and trailing whitespace before broadcasting chat messages.
    */
   it("trims and accepts valid string messages within maximumLength", () => {
      const validator = new ChatMessageValidator({ maximumLength: 20 })

      expect(validator.validateMessage("  Hello world!  ")).toEqual({
         isValid: true,
         sanitizedMessage: "Hello world!",
      })
   })

   /**
    * Verifies non-string, empty, whitespace-only, and oversized payloads are rejected.
    * Use-case: Blocks malformed or abusive chat payloads before they reach connected clients.
    */
   it("rejects non-strings, whitespace-only strings, and oversized messages", () => {
      const validator = new ChatMessageValidator({ maximumLength: 10 })

      expect(validator.validateMessage(12345)).toEqual({
         isValid: false,
         rejectionReason: "Chat message must be a string",
      })
      expect(validator.validateMessage("   \t\n ")).toEqual({
         isValid: false,
         rejectionReason: "Chat message cannot be empty",
      })
      expect(validator.validateMessage("12345678901")).toEqual({
         isValid: false,
         rejectionReason: "Chat message exceeds maximum length of 10 characters",
      })
   })
})
