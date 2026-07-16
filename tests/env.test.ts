import { describe, expect, it } from "vitest";
import { evaluateEnvProblems } from "@/lib/env";

describe("environment validation", () => {
  it("requires DATABASE_URL", () => {
    expect(evaluateEnvProblems({ databaseUrl: "", nodeEnv: "production" })).toContain(
      "DATABASE_URL is required.",
    );
  });

  it("rejects an empty DB password in production", () => {
    const problems = evaluateEnvProblems({
      databaseUrl: "mysql://root:@db:3306/x",
      nodeEnv: "production",
    });
    expect(problems.some((s) => s.includes("empty or placeholder password"))).toBe(true);
  });

  it("rejects the 'changeme' placeholder in production", () => {
    const problems = evaluateEnvProblems({
      databaseUrl: "mysql://root:changeme@db:3306/x",
      nodeEnv: "production",
    });
    expect(problems.some((s) => s.includes("empty or placeholder password"))).toBe(true);
  });

  it("accepts a strong password in production", () => {
    expect(
      evaluateEnvProblems({ databaseUrl: "mysql://root:S3cret-xyz@db:3306/x", nodeEnv: "production" }),
    ).toEqual([]);
  });

  it("is lenient in development (empty password allowed)", () => {
    expect(
      evaluateEnvProblems({ databaseUrl: "mysql://root:@db:3306/x", nodeEnv: "development" }),
    ).toEqual([]);
  });
});
