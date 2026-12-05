import { createHash, randomBytes } from "crypto";

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function generateKeyString(): string {
  return "va_" + randomBytes(16).toString("hex");
}

export function generateScriptId(): string {
  return randomBytes(16).toString("hex");
}

export function generateApiKey(): string {
  return "vak_" + randomBytes(24).toString("hex");
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}
