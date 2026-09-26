import { createInterface, type Interface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

export type ParsedArgs = Record<string, string | boolean>;

/** Supports `--key=value`, `--key value` and bare `--flag`. */
export function parseArgs(argv: string[]): ParsedArgs {
  const args: ParsedArgs = {};

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token || !token.startsWith("--")) continue;

    const body = token.slice(2);
    const equals = body.indexOf("=");
    if (equals !== -1) {
      args[body.slice(0, equals)] = body.slice(equals + 1);
      continue;
    }

    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[body] = next;
      i++;
    } else {
      args[body] = true;
    }
  }

  return args;
}

export function createPrompter(interactive: boolean) {
  const rl: Interface | null = interactive
    ? createInterface({ input: stdin, output: stdout })
    : null;

  /**
   * Resolves a value from --flags first, then by asking. When there is no TTY
   * (CI, piped input) an unanswerable question falls back to `fallback`, or
   * throws when there is nothing sensible to fall back to.
   */
  async function ask(options: {
    label: string;
    provided?: string;
    fallback?: string;
    validate?: (value: string) => string | null;
  }): Promise<string> {
    const { label, provided, fallback, validate } = options;

    if (provided !== undefined) {
      const error = validate?.(provided);
      if (error) throw new Error(`${label}: ${error}`);
      return provided;
    }

    if (!rl) {
      if (fallback === undefined) {
        throw new Error(
          `Missing value for "${label}" and no TTY to prompt on. Pass it as a --flag.`,
        );
      }
      return fallback;
    }

    for (;;) {
      const suffix = fallback === undefined ? "" : ` [${fallback}]`;
      const answer = (await rl.question(`${label}${suffix}: `)).trim();
      const value = answer === "" && fallback !== undefined ? fallback : answer;

      const error = validate?.(value);
      if (!error) return value;
      console.log(`  ↳ ${error}`);
    }
  }

  return {
    ask,
    close: () => rl?.close(),
  };
}

export function isEmail(value: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : "Not a valid email.";
}

export function isPositiveInt(max: number) {
  return (value: string): string | null => {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return "Enter a whole number of 1 or more.";
    }
    if (parsed > max) return `That is a lot. Keep it at ${max} or below.`;
    return null;
  };
}

export function isNonEmpty(value: string): string | null {
  return value.trim().length > 0 ? null : "Cannot be empty.";
}

export function minLength(length: number) {
  return (value: string): string | null =>
    value.length >= length ? null : `Must be at least ${length} characters.`;
}
