import { describe, expect, test } from "bun:test"
import {
   DEFAULT_SERVER_ERROR_MESSAGE,
   extractServerErrorMessage,
   MAX_SERVER_ERROR_LENGTH,
} from "../src/adapters/socket-error.js"

describe("extractServerErrorMessage", () => {
   test("extracts and trims server reason objects matching emitError payloads", () => {
      expect(extractServerErrorMessage({ reason: "  Rate limit exceeded.  " })).toBe(
         "Rate limit exceeded.",
      )
      expect(extractServerErrorMessage({ reason: "Primary reason", message: "Secondary" })).toBe(
         "Primary reason",
      )
   })

   test("falls back to object message property or raw string payloads", () => {
      expect(extractServerErrorMessage({ reason: "   ", message: "  Fallback detail  " })).toBe(
         "Fallback detail",
      )
      expect(extractServerErrorMessage("  Raw server warning  ")).toBe("Raw server warning")
   })

   test("truncates oversized error strings to MAX_SERVER_ERROR_LENGTH", () => {
      const oversizedReason = "x".repeat(MAX_SERVER_ERROR_LENGTH + 50)

      expect(extractServerErrorMessage({ reason: oversizedReason })).toBe(
         "x".repeat(MAX_SERVER_ERROR_LENGTH),
      )
      expect(extractServerErrorMessage(oversizedReason).length).toBe(MAX_SERVER_ERROR_LENGTH)
   })

   test("returns default message for empty or malformed payloads", () => {
      expect(extractServerErrorMessage(null)).toBe(DEFAULT_SERVER_ERROR_MESSAGE)
      expect(extractServerErrorMessage(undefined)).toBe(DEFAULT_SERVER_ERROR_MESSAGE)
      expect(extractServerErrorMessage(404)).toBe(DEFAULT_SERVER_ERROR_MESSAGE)
      expect(extractServerErrorMessage("   ")).toBe(DEFAULT_SERVER_ERROR_MESSAGE)
      expect(extractServerErrorMessage({ reason: "" })).toBe(DEFAULT_SERVER_ERROR_MESSAGE)
   })
})
