import { describe, expect, test } from "bun:test"
import {
   createChatConfiguration,
   DEFAULT_SOCKET_SERVER_ADDRESS,
   MAX_MESSAGE_LENGTH,
} from "../src/models/chat-configuration.model.js"

describe("chat-configuration.model", () => {
   test("falls back to default localhost address when environment is missing", () => {
      const missingEnvironmentConfig = createChatConfiguration(undefined)

      expect(missingEnvironmentConfig.socketServerAddress).toBe(DEFAULT_SOCKET_SERVER_ADDRESS)
      expect(missingEnvironmentConfig.maximumMessageLength).toBe(MAX_MESSAGE_LENGTH)
   })

   test("rejects non-http protocols and blank environment URLs", () => {
      const invalidProtocolConfig = createChatConfiguration({
         VITE_SOCKET_SERVER_URL: "javascript:alert(1)",
      })
      const blankAddressConfig = createChatConfiguration({
         VITE_SOCKET_SERVER_URL: "   ",
      })

      expect(invalidProtocolConfig.socketServerAddress).toBe(DEFAULT_SOCKET_SERVER_ADDRESS)
      expect(blankAddressConfig.socketServerAddress).toBe(DEFAULT_SOCKET_SERVER_ADDRESS)
   })

   test("accepts valid http and https server addresses", () => {
      const validEnvironmentConfig = createChatConfiguration({
         VITE_SOCKET_SERVER_URL: "https://chat.example.com",
      })

      expect(validEnvironmentConfig.socketServerAddress).toBe("https://chat.example.com")
   })
})
