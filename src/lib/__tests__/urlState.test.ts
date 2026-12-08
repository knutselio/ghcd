import { describe, expect, it } from "vitest";
import { decodeState, encodeState } from "../useSettings";

describe("URL state", () => {
  it("round-trips users, repos and both stat lists", () => {
    const state = {
      users: ["alice", "bob"],
      org: "acme",
      stats: ["commits"],
      repos: ["acme/web", "other/api"],
      repoStats: ["prs", "release"],
    };
    expect(decodeState(encodeState(state))).toEqual(state);
  });

  it("accepts a state with only repos", () => {
    expect(decodeState(encodeState({ repos: ["acme/web"] }))).toEqual({ repos: ["acme/web"] });
  });

  it("drops malformed repo lists", () => {
    const encoded = btoa(JSON.stringify({ users: ["alice"], repos: [1, 2], repoStats: "prs" }));
    expect(decodeState(encoded)).toEqual({ users: ["alice"] });
  });

  it("returns null for garbage", () => {
    expect(decodeState("not-base64-json")).toBeNull();
  });
});
