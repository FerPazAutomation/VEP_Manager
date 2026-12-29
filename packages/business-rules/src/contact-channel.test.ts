import { describe, expect, it } from "vitest";
import { contactChannelFor } from "./contact-channel.js";

describe("canal de contacto previsto", () => {
  it.each([
    ["+5491100000001", "cliente@ficticio.test", "BOTH"],
    ["+5491100000001", null, "PHONE"],
    [null, "cliente@ficticio.test", "EMAIL"],
    [null, null, "NONE"],
    ["", "", "NONE"],
  ] as const)("phone=%s email=%s → %s", (phone, email, expected) => {
    expect(contactChannelFor(phone, email)).toBe(expected);
  });
});
