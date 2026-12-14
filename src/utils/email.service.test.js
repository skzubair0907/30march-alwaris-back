import { afterEach, describe, expect, it } from "@jest/globals";
import { isEmailConfigured } from "./email.service.js";

const smtpKeys = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_SECURE",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
];
const originalEnv = Object.fromEntries(
  smtpKeys.map((key) => [key, process.env[key]]),
);

afterEach(() => {
  for (const key of smtpKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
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
});
