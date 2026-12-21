import { describe, expect, it } from "bun:test"
import {
   createServerConfiguration,
   parseAllowedOrigin,
   parseBoundedInteger,
} from "../models/server-configuration.model.js"

describe("server-configuration.model (connect-and-disconnect)", () => {
   /**
    * Verifies default configuration values when environment variables are omitted.
    * Use-case: Ensures safe standalone execution out of the box.
    */
   it("returns safe defaults when environment variables are unset", () => {
      const configuration = createServerConfiguration({})

      expect(configuration).toEqual({
         port: 3000,
         allowedClientOrigin: "http://localhost:3000",
         maxHttpBufferSize: 16384,
      })
   })

   /**
    * Verifies valid environment overrides are parsed accurately.
    * Use-case: Supports custom runtime ports, origins, and buffer ceilings.
    */
   it("parses valid custom environment settings", () => {
      const configuration = createServerConfiguration({
         PORT: "3500",
         STANDALONE_CLIENT_ORIGIN: "http://127.0.0.1:3500",
         SOCKET_MAX_HTTP_BUFFER_SIZE: "65536",
      })

      expect(configuration).toEqual({
         port: 3500,
         allowedClientOrigin: "http://127.0.0.1:3500",
         maxHttpBufferSize: 65536,
      })
   })

   /**
    * Verifies unsafe origins, credentialed URLs, and out-of-range numeric values fail validation.
    * Use-case: Blocks wildcard CORS, embedded credentials, and malformed numeric overrides at startup.
    */
   it("rejects invalid origins, credentialed URLs, and out-of-bounds integers", () => {
      expect(() => parseAllowedOrigin("*", "http://localhost:3000")).toThrow(TypeError)
      expect(() =>
         parseAllowedOrigin("http://user:pass@localhost:3000", "http://localhost:3000"),
      ).toThrow(TypeError)
      expect(() => parseBoundedInteger("0", 3000, 1, 65535, "PORT")).toThrow(RangeError)
   })
})
