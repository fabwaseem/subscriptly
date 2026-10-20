import { env, isEmailConfigured } from "./env";

export interface OutboundEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export type EmailResult =
  | { delivered: true; provider: "resend"; id: string }
  | { delivered: false; reason: "no-provider" | "provider-error"; error?: string };

/**
 * Sends a transactional email through Resend when RESEND_API_KEY is set.
 * When no provider is configured the message is logged (including any action
 * link) for local development and `delivered: false` is returned — callers
 * must never claim an email was sent in that case.
 */
export async function sendEmail(email: OutboundEmail): Promise<EmailResult> {
  if (!isEmailConfigured) {
    console.info(
      `\n[email:dev-fallback] No RESEND_API_KEY configured — email NOT sent.\n` +
        `  To: ${email.to}\n  Subject: ${email.subject}\n  Body:\n${email.text}\n`,
    );
    return { delivered: false, reason: "no-provider" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error("[email] Resend request failed:", res.status, body);
      return { delivered: false, reason: "provider-error", error: `HTTP ${res.status}` };
    }

    const data = (await res.json()) as { id: string };
    return { delivered: true, provider: "resend", id: data.id };
  } catch (error) {
    console.error("[email] Resend request threw:", error);
    return { delivered: false, reason: "provider-error", error: String(error) };
  }
}

function wrap(title: string, bodyHtml: string, actionUrl: string, actionLabel: string) {
  return {
    html: `<!doctype html><html><body style="font-family:system-ui,sans-serif;background:#0b0b10;color:#f4f4f5;padding:32px">
      <div style="max-width:480px;margin:0 auto;background:#14141c;border:1px solid #262633;border-radius:12px;padding:32px">
        <p style="font-size:20px;font-weight:700;margin:0 0 8px">Subscriptly</p>
        <h1 style="font-size:18px;margin:0 0 12px">${title}</h1>
        <p style="color:#a1a1aa;line-height:1.6">${bodyHtml}</p>
        <p style="margin:24px 0"><a href="${actionUrl}" style="background:#7c6cf6;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${actionLabel}</a></p>
        <p style="color:#71717a;font-size:12px">If you did not request this, you can ignore this email.</p>
      </div></body></html>`,
    text: `${title}\n\n${bodyHtml.replace(/<[^>]+>/g, "")}\n\n${actionLabel}: ${actionUrl}`,
  };
}

export function verificationEmail(to: string, url: string) {
  const { html, text } = wrap(
    "Verify your email address",
    "Welcome to Subscriptly. Confirm your email address to activate your account.",
    url,
    "Verify email",
  );
  return sendEmail({ to, subject: "Verify your Subscriptly email", html, text });
}

export function passwordResetEmail(to: string, url: string) {
  const { html, text } = wrap(
    "Reset your password",
    "We received a request to reset the password for your Subscriptly account. This link expires soon.",
    url,
    "Reset password",
  );
  return sendEmail({ to, subject: "Reset your Subscriptly password", html, text });
}
