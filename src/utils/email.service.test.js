import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { isEmailConfigured, sendEmail } from "./email.service.js";

const smtpKeys = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_SECURE",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
  "RESEND_API_KEY",
  "RESEND_FROM",
  "BREVO_API_KEY",
  "BREVO_FROM",
];
const originalEnv = Object.fromEntries(
  smtpKeys.map((key) => [key, process.env[key]]),
);

afterEach(() => {
  for (const key of smtpKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
  jest.restoreAllMocks();
});

describe("email.service configuration", () => {
  it("rejects Gmail SMTP when credentials are missing or template placeholders", () => {
    Object.assign(process.env, {
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      SMTP_FROM: "Skyline Shipping <skyzubair0907@gmail.com>",
    });
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    expect(isEmailConfigured()).toBe(false);

    process.env.SMTP_USER = "your-full-gmail-address";
    process.env.SMTP_PASS = "an-app-password";
    expect(isEmailConfigured()).toBe(false);
  });

  it("accepts Gmail SMTP when a sender account and app password are configured", () => {
    Object.assign(process.env, {
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      SMTP_USER: "skzubair0907@gmail.com",
      SMTP_PASS: "abcd efgh ijkl mnop",
      SMTP_FROM: "Skyline Shipping <skyzubair0907@gmail.com>",
    });

    expect(isEmailConfigured()).toBe(true);
  });

  it("sends through Resend HTTPS when an API key is configured", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    delete process.env.RESEND_FROM;
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ id: "email_test_id" }),
    });

    expect(isEmailConfigured()).toBe(true);
    await expect(
      sendEmail({ to: "test@example.com", subject: "Test", text: "Hello" }),
    ).resolves.toEqual({ messageId: "email_test_id" });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer re_test_key",
        }),
        body: JSON.stringify({
          from: "Skyline Shipping <onboarding@resend.dev>",
          to: ["test@example.com"],
          subject: "Test",
          text: "Hello",
        }),
      }),
    );
  });

  it("reports API errors returned by Resend", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ message: "Domain is not verified" }),
    });

    await expect(
      sendEmail({ to: "test@example.com", subject: "Test", text: "Hello" }),
    ).rejects.toThrow("Domain is not verified");
  });

  it("sends through Brevo HTTPS with a verified sender email", async () => {
    process.env.BREVO_API_KEY = "brevo_test_key";
    process.env.BREVO_FROM = "skzubair0907@gmail.com";
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ messageId: "<brevo-test-id>" }),
    });

    expect(isEmailConfigured()).toBe(true);
    await expect(
      sendEmail({ to: "recipient@example.com", subject: "Test", text: "Hello" }),
    ).resolves.toEqual({ messageId: "<brevo-test-id>" });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.brevo.com/v3/smtp/email",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "api-key": "brevo_test_key" }),
        body: JSON.stringify({
          sender: { email: "skzubair0907@gmail.com", name: "Skyline Shipping" },
          to: [{ email: "recipient@example.com" }],
          subject: "Test",
          textContent: "Hello",
        }),
      }),
    );
  });
});
