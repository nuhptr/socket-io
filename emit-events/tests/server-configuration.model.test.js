import { describe, expect, it } from "bun:test"
import {
   createServerConfiguration,
   parseAllowedOrigin,
   parseBoundedInteger,
} from "../models/server-configuration.model.js"

describe("server-configuration.model (emit-events)", () => {
   /**
    * Verifies default configuration values when environment variables are omitted.
    * Use-case: Guarantees safe standalone startup defaults.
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
    * Verifies custom valid environment overrides are parsed and normalized.
    * Use-case: Allows operators to override port, origin, and payload limit safely.
    */
   it("parses valid custom environment settings", () => {
      const configuration = createServerConfiguration({
         PORT: "8080",
         STANDALONE_CLIENT_ORIGIN: "https://chat.example.com/",
         SOCKET_MAX_HTTP_BUFFER_SIZE: "4096",
      })

      expect(configuration).toEqual({
         port: 8080,
         allowedClientOrigin: "https://chat.example.com",
         maxHttpBufferSize: 4096,
      })
   })

   /**
    * Verifies wildcard origins, credentialed URLs, and invalid integers are rejected.
    * Use-case: Enforces strict origin and buffer configuration invariants.
    */
   it("rejects wildcard origins, credentialed URLs, and out-of-bounds integers", () => {
      expect(() => parseAllowedOrigin("*", "http://localhost:3000")).toThrow(TypeError)
      expect(() =>
         parseAllowedOrigin("http://user:pass@localhost:3000", "http://localhost:3000"),
      ).toThrow(TypeError)
      expect(() =>
         parseBoundedInteger("2097152", 16384, 1024, 1048576, "SOCKET_MAX_HTTP_BUFFER_SIZE"),
      ).toThrow(RangeError)
   })
})
