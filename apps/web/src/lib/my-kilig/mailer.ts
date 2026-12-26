/**
 * Transactional email for My VeeWatch — magic links today, the
 * follow-digest later. Sent via Resend's HTTPS API with plain
 * fetch: no SDK dependency to keep in sync.
 *
 * Degrades gracefully when no key is configured (RESEND_API_KEY
 * unset): sendMagicLink() returns sent: false and the caller tells
 * the viewer honestly that email isn't set up yet, instead of
 * pretending a link is on its way. The key is never invented and
 * never logged. In non-production only, the link is also logged to
 * the server console when no key is set, so sign-in stays testable
 * in dev without an email provider — production never does this.
 *
 * Sending domain: veereel.tv (RESEND_FROM_EMAIL, default
 * "My VeeWatch <hello@veereel.tv>"). The domain must be verified in
 * Resend (DNS records on veereel.tv) before real mail flows — until
 * then Resend rejects with a domain error, which surfaces here as
 * sent: false rather than a thrown exception.
 */

const RESEND_API_URL = "https://api.resend.com/emails";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function fromAddress(): string {
  return process.env.RESEND_FROM_EMAIL?.trim() || "My VeeWatch <hello@veereel.tv>";
}

export interface SendResult {
  sent: boolean;
  /** Short machine-readable reason when not sent: "not-configured" | "provider-error". */
  reason?: string;
  /** Human line for logs only — never shown to the viewer verbatim when it contains provider detail. */
  detail?: string;
}

export async function sendMagicLinkEmail(
  to: string,
  magicLinkUrl: string,
  opts?: { app?: boolean },
): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    // Dev-only escape hatch: without a provider there is no way to
    // deliver the link, but sign-in must stay testable locally.
    if (process.env.NODE_ENV !== "production") {
      console.info(`[my-veewatch] RESEND_API_KEY is not set — magic link for ${to}: ${magicLinkUrl}`);
    }
    return { sent: false, reason: "not-configured" };
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to,
        subject: "Your My VeeWatch sign-in link",
        html: [
          opts?.app
            ? `<p>Hi — here's your sign-in link for the VeeWatch app. Tap it on the phone with VeeWatch installed and it signs you straight in:</p>`
            : `<p>Hi — here's your sign-in link for My VeeWatch:</p>`,
          `<p><a href="${magicLinkUrl}">Sign in to My VeeWatch</a></p>`,
          `<p>This link works once and expires in 30 minutes. If you didn't ask for it, you can ignore this email — nothing changes on your account.</p>`,
          `<p>Once you're in, you stay signed in until you hit logout.</p>`,
        ].join("\n"),
        text: [
          opts?.app
            ? `Hi — here's your sign-in link for the VeeWatch app. Tap it on the phone with VeeWatch installed and it signs you straight in:`
            : `Hi — here's your sign-in link for My VeeWatch:`,
          ``,
          magicLinkUrl,
          ``,
          `This link works once and expires in 30 minutes. If you didn't ask for it, you can ignore this email — nothing changes on your account.`,
          ``,
          `Once you're in, you stay signed in until you hit logout.`,
        ].join("\n"),
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(`[my-veewatch] Resend rejected the magic-link email (HTTP ${res.status}): ${detail.slice(0, 300)}`);
      return { sent: false, reason: "provider-error", detail: `Resend HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error("[my-veewatch] Failed to reach Resend:", error);
    return { sent: false, reason: "provider-error", detail: "Could not reach the email provider" };
  }
}
