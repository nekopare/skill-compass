import { describe, expect, it } from "vitest";
import { formatCliError } from "../src/cli/errors.js";

describe("CLI error formatting", () => {
  it("returns stable JSON error objects without stack traces", () => {
    const error = formatCliError(new Error("Something failed"));

    expect(error).toEqual({
      error: {
        code: "SKILL_COMPASS_ERROR",
        message: "Something failed",
      },
    });
    expect(JSON.stringify(error)).not.toContain("stack");
  });
});
