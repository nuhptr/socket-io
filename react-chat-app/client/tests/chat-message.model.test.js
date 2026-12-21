import { describe, expect, test } from "bun:test"
import { MAX_MESSAGE_LENGTH } from "../src/models/chat-configuration.model.js"
import {
   createChatMessageValidator,
   normalizeIncomingMessage,
   validateOutgoingMessage,
} from "../src/models/chat-message.model.js"

describe("chat-message.model", () => {
   test("rejects non-string, empty, and whitespace-only outgoing messages", () => {
      expect(validateOutgoingMessage(null)).toEqual({
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message must be valid text.",
      })

      expect(validateOutgoingMessage("   \t\n  ")).toEqual({
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message cannot be empty.",
      })
   })

   test("rejects outgoing messages exceeding maximum length", () => {
      const oversizedMessage = "a".repeat(MAX_MESSAGE_LENGTH + 1)
      const validationResult = validateOutgoingMessage(oversizedMessage)

      expect(validationResult.valid).toBe(false)
      expect(validationResult.sanitizedMessage).toBe("")
      expect(validationResult.rejectionReason).toBe(
         `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
      )
   })

   test("trims and accepts valid outgoing messages", () => {
      const validationResult = validateOutgoingMessage("   Hello Socket.IO   ", 100)

      expect(validationResult).toEqual({
         valid: true,
         sanitizedMessage: "Hello Socket.IO",
         rejectionReason: "",
      })
   })

   test("normalizes incoming messages by trimming, ignoring blanks, and enforcing bounds", () => {
      const validator = createChatMessageValidator(4)

      expect(normalizeIncomingMessage(42)).toBeNull()
      expect(normalizeIncomingMessage("   ")).toBeNull()
      expect(normalizeIncomingMessage("  Welcome  ", 20)).toBe("Welcome")
      expect(validator.normalizeIncomingMessage("abcdef")).toBe("abcd")
   })
})
