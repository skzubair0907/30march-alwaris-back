import nodemailer from "nodemailer";

function getBrevoConfig() {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const from = process.env.BREVO_FROM?.trim();
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;

  return {
    apiKey,
    from:
      process.env.RESEND_FROM?.trim() ||
      "Skyline Shipping <onboarding@resend.dev>",
  };
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim();
  if (!host || !from) return null;

  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const isGmail = /(^|\.)gmail\.com$/i.test(host);
  const hasPlaceholderCredentials = [user, pass].some((value) =>
    /^(your[-_ ]|example|changeme|placeholder)/i.test(value || ""),
  );
  // Gmail SMTP requires an authenticated account and an app password. Treat
  // template values as unconfigured so automatic booking mail cannot look
  // successful when Nodemailer is using placeholder credentials.
  if (hasPlaceholderCredentials || (isGmail && (!user || !pass))) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;

  return {
    host,
    port,
    secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    ...(user && pass ? { auth: { user, pass } } : {}),
    from,
  };
}

function isEmailConfigured() {
  return Boolean(getBrevoConfig() || getResendConfig() || getSmtpConfig());
}

async function sendEmail({ to, subject, text }) {
  const brevoConfig = getBrevoConfig();
  if (brevoConfig) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": brevoConfig.apiKey,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: brevoConfig.from, name: "Skyline Shipping" },
        to: (Array.isArray(to) ? to : [to]).map((email) => ({ email })),
        subject,
        textContent: text,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        result.message || `Brevo request failed (${response.status})`,
      );
    }
    return { messageId: result.messageId };
  }

  const resendConfig = getResendConfig();
  if (resendConfig) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendConfig.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: resendConfig.from,
        to: Array.isArray(to) ? to : [to],
        subject,
        text,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        result.message || result.error || `Resend request failed (${response.status})`,
      );
    }
    return { messageId: result.id };
  }

  const config = getSmtpConfig();
  if (!config) throw new Error("Email settings are not configured");

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    ...(config.auth ? { auth: config.auth } : {}),
  });

  return transporter.sendMail({
    from: config.from,
    to,
    subject,
    text,
  });
}

export { isEmailConfigured, sendEmail };
