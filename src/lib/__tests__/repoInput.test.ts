import { describe, expect, it } from "vitest";
import { parseRepoInput } from "../repoInput";

describe("parseRepoInput", () => {
  it.each([
    ["owner/name", "owner/name"],
    ["  Owner/Name  ", "owner/name"],
    ["owner/name/", "owner/name"],
    ["owner/my.repo_name-2", "owner/my.repo_name-2"],
    ["https://github.com/owner/name", "owner/name"],
    ["http://www.github.com/owner/name", "owner/name"],
    ["github.com/owner/name", "owner/name"],
    ["https://github.com/owner/name/pulls?q=is%3Aopen", "owner/name"],
    ["https://github.com/owner/name/tree/main/src", "owner/name"],
    ["https://github.com/owner/name.git", "owner/name"],
    ["https://github.com/owner/name#readme", "owner/name"],
  ])("parses %j", (input, expected) => {
    expect(parseRepoInput(input)).toBe(expected);
  });

  it.each([
    "",
    "owner",
    "owner/",
    "/name",
    "own er/name",
    "owner/na me",
    "owner_x/name",
    "owner/..",
    "https://gitlab.com/owner/name",
    "https://github.com/owner",
  ])("rejects %j", (input) => {
    expect(parseRepoInput(input)).toBeNull();
  });
});
