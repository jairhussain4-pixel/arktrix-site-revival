import { describe, expect, it } from "vitest";
import { parseCounselReply } from "../members-counsel";

describe("parseCounselReply", () => {
  it("extracts a known audio id and strips the line", () => {
    expect(parseCounselReply("Peace be with you.\nAUDIO: night")).toEqual({ text: "Peace be with you.", audio: "night" });
  });
  it("ignores unknown audio ids", () => {
    expect(parseCounselReply("Hi\nAUDIO: rock").audio).toBeNull();
  });
});
