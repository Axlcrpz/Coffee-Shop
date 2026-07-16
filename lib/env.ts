// Centralized environment validation + typed config. Imported early (via
// lib/prisma) so a misconfiguration fails fast at runtime with a clear message
// instead of surfacing as a confusing downstream error.
//
// Validation is skipped during `next build` (NEXT_PHASE) because the builder
// image legitimately has no DATABASE_URL — it is provided at runtime.

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

const DATABASE_URL = clean(process.env.DATABASE_URL);
const NODE_ENV = process.env.NODE_ENV ?? "development";
const isProd = NODE_ENV === "production";
const APP_URL = clean(process.env.APP_URL) ?? "http://localhost:3000";

// Pure + exported so it can be unit-tested without touching process.env.
export function evaluateEnvProblems(input: {
  databaseUrl?: string;
  nodeEnv?: string;
}): string[] {
  const problems: string[] = [];
  const databaseUrl = input.databaseUrl?.trim();
  const isProduction = input.nodeEnv === "production";

  if (!databaseUrl) {
    problems.push("DATABASE_URL is required.");
  }

  // In production, refuse to boot with an empty or placeholder DB password.
  if (isProduction && databaseUrl) {
    const emptyPassword = /:\/\/[^:/@]+:@/.test(databaseUrl);
    const placeholder = /:changeme@/i.test(databaseUrl);
    if (emptyPassword || placeholder) {
      problems.push(
        "DATABASE_URL has an empty or placeholder password. Set a strong DB_ROOT_PASSWORD in production.",
      );
    }
  }

  return problems;
}

function validate(): void {
  const problems = evaluateEnvProblems({ databaseUrl: DATABASE_URL, nodeEnv: NODE_ENV });
  if (problems.length > 0) {
    throw new Error("Invalid environment configuration:\n - " + problems.join("\n - "));
  }
}

if (!isBuildPhase) validate();

const smtpHost = clean(process.env.SMTP_HOST);

export const env = {
  databaseUrl: DATABASE_URL ?? "",
  appUrl: APP_URL,
  isProd,
  // Transactional email is optional: when SMTP isn't configured, the mailer
  // logs instead of sending (see lib/email.ts).
  smtp: smtpHost
    ? {
        host: smtpHost,
        port: Number(process.env.SMTP_PORT ?? 587),
        user: clean(process.env.SMTP_USER),
        pass: clean(process.env.SMTP_PASS),
        from: clean(process.env.SMTP_FROM) ?? "BREWfromHOME <no-reply@brewfromhome.coffee>",
      }
    : null,
};

export type AppEnv = typeof env;
