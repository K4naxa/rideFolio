/**
 * Thin client over the Mailpit REST API (https://mailpit.axllent.org/docs/api-v1/).
 * Used in Playwright tests to retrieve verification links sent by Better Auth.
 */

const MAILPIT_BASE_URL = process.env.MAILPIT_URL ?? "http://localhost:8025";

interface MailpitMessageSummary {
  ID: string;
  From: { Address: string; Name: string };
  To: { Address: string; Name: string }[];
  Subject: string;
  Created: string;
}

interface MailpitMessage {
  ID: string;
  Subject: string;
  Text: string;
  HTML: string;
}

interface MailpitListResponse {
  messages: MailpitMessageSummary[];
  total: number;
  unread: number;
}

/**
 * Delete every message in the inbox. Call before each test to ensure a clean slate.
 */
export async function clearInbox(): Promise<void> {
  const res = await fetch(`${MAILPIT_BASE_URL}/api/v1/messages`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Mailpit clearInbox failed: ${res.status} ${res.statusText}`);
}

/**
 * Poll Mailpit until a message addressed to `recipient` arrives, or time out.
 * Returns the full message (Text + HTML).
 */
export async function waitForMessageTo(recipient: string, timeoutMs = 15_000): Promise<MailpitMessage> {
  const deadline = Date.now() + timeoutMs;
  const intervalMs = 250;
  const normalized = recipient.toLowerCase();

  while (Date.now() < deadline) {
    const res = await fetch(`${MAILPIT_BASE_URL}/api/v1/messages?limit=50`);
    if (!res.ok) throw new Error(`Mailpit list failed: ${res.status} ${res.statusText}`);
    const body = (await res.json()) as MailpitListResponse;

    const match = body.messages.find((m) => m.To.some((t) => t.Address.toLowerCase() === normalized));

    if (match) {
      const detailRes = await fetch(`${MAILPIT_BASE_URL}/api/v1/message/${match.ID}`);
      if (!detailRes.ok) throw new Error(`Mailpit fetch failed: ${detailRes.status}`);
      return (await detailRes.json()) as MailpitMessage;
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error(`No email arrived for ${recipient} within ${timeoutMs}ms`);
}

/**
 * Pull the email verification link out of a message body.
 *
 * Better Auth sends a transactional email containing a single URL that points at
 *   {BACKEND_URL}/api/auth/verify-email?token=...&callbackURL=...
 * Both the HTML and Text bodies contain that URL. The Text body is plainer, so
 * extracting from there avoids HTML parsing entirely.
 */
export function extractVerificationUrl(message: MailpitMessage): string {
  const pattern = /https?:\/\/[^\s"<]+\/api\/auth\/verify-email[^\s"<]*/;

  const fromText = message.Text.match(pattern);
  if (fromText) return fromText[0];

  const fromHtml = message.HTML.match(pattern);
  if (fromHtml) return fromHtml[0].replace(/&amp;/g, "&");

  const snippet = (message.Text || message.HTML || "").slice(0, 200);
  throw new Error(`No verification URL found in message. Body snippet: ${snippet}`);
}

/**
 * Convenience: wait for the verification email and return the click-through URL.
 */
export async function waitForVerificationLink(recipient: string, timeoutMs?: number): Promise<string> {
  const message = await waitForMessageTo(recipient, timeoutMs);
  return extractVerificationUrl(message);
}
