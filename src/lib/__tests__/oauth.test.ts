import { describe, expect, it } from "vitest";
import { hasRepoScope } from "../oauth";

describe("hasRepoScope", () => {
  it.each([
    [undefined, false],
    ["", false],
    ["read:user,read:org", false],
    ["read:org,read:user,repo", true],
    ["repo", true],
    ["read:user, repo", true],
    ["repo:status,public_repo", false],
  ])("%j -> %s", (scope, expected) => {
    expect(hasRepoScope(scope)).toBe(expected);
  });
});
