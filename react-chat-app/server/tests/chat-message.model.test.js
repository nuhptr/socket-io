import { describe, expect, test } from "bun:test"
import { ChatMessageValidator } from "../models/chat-message.model.js"

describe("ChatMessageValidator", () => {
   test("throws when initialized with invalid maxMessageLength", () => {
      expect(() => new ChatMessageValidator({ maxMessageLength: 0 })).toThrow(
         "Invalid maxMessageLength",
      )
      expect(() => new ChatMessageValidator({ maxMessageLength: -10 })).toThrow(
         "Invalid maxMessageLength",
      )
      expect(() => new ChatMessageValidator({ maxMessageLength: 12.5 })).toThrow(
         "Invalid maxMessageLength",
      )
   })

   test("rejects non-string message payloads", () => {
      const messageValidator = new ChatMessageValidator({ maxMessageLength: 500 })

      for (const invalidPayload of [null, undefined, 123, true, {}, ["hello"]]) {
         const validationResult = messageValidator.validate(invalidPayload)
         expect(validationResult).toEqual({
            valid: false,
            sanitizedMessage: "",
            rejectionReason: "Message payload must be a string.",
         })
      }
   })

   test("rejects empty and whitespace-only strings", () => {
      const messageValidator = new ChatMessageValidator({ maxMessageLength: 500 })

      expect(messageValidator.validate("")).toEqual({
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message cannot be empty.",
      })
      expect(messageValidator.validate("   \n\t  ")).toEqual({
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message cannot be empty.",
      })
   })

   test("rejects messages exceeding configured maxMessageLength after trimming", () => {
      const messageValidator = new ChatMessageValidator({ maxMessageLength: 5 })

      expect(messageValidator.validate("123456")).toEqual({
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message exceeds maximum allowed length of 5 characters.",
      })
   })

   test("accepts and trims valid messages within maxMessageLength", () => {
      const messageValidator = new ChatMessageValidator({ maxMessageLength: 5 })

      expect(messageValidator.validate("  hello  ")).toEqual({
         valid: true,
         sanitizedMessage: "hello",
         rejectionReason: null,
      })
   })
})
