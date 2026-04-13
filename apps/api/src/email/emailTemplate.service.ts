import { Injectable } from '@nestjs/common';

@Injectable()
export class EmailTemplateService {
  getOtpVerificationEmail(otp: string): string {
    return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta name="color-scheme" content="light dark">
        <meta name="supported-color-schemes" content="light dark">
        <title>Your RideFolio verification code</title>
        <style>
          :root { color-scheme: light dark; }

          body {
            margin: 0;
            padding: 0;
            background-color: #fbfaf7;
            font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.55;
            -webkit-font-smoothing: antialiased;
            color: #211f1b;
          }

          .wrap { background-color: #fbfaf7; padding: 48px 20px; }
          .container { max-width: 440px; margin: 0 auto; }

          .brand {
            display: block;
            margin-bottom: 40px;
            font-size: 14px;
            font-weight: 700;
            letter-spacing: -0.1px;
            color: #211f1b;
            text-decoration: none;
          }
          .brand-dot {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 2px;
            background-color: #d99523;
            margin-right: 8px;
            vertical-align: 1px;
          }

          .eyebrow {
            font-size: 12px;
            font-weight: 500;
            letter-spacing: 0.4px;
            text-transform: uppercase;
            color: #8a8679;
            margin: 0 0 10px 0;
          }
          .title {
            font-size: 26px;
            font-weight: 600;
            line-height: 1.25;
            color: #211f1b;
            margin: 0 0 10px 0;
            letter-spacing: -0.3px;
          }
          .lede {
            font-size: 15px;
            color: #5a574e;
            margin: 0 0 32px 0;
          }

          .code-block {
            background-color: #ffffff;
            border: 1px solid #ece7db;
            border-radius: 10px;
            padding: 24px 20px;
            text-align: center;
          }
          .code {
            display: inline-block;
            font-family: 'SFMono-Regular', 'Roboto Mono', Menlo, Consolas, monospace;
            font-size: 34px;
            font-weight: 600;
            letter-spacing: 10px;
            color: #211f1b;
            padding-left: 10px;
          }
          .code-meta {
            margin: 14px 0 0 0;
            font-size: 12px;
            color: #8a8679;
          }

          .divider {
            height: 1px;
            background-color: #ece7db;
            border: 0;
            margin: 36px 0 20px 0;
          }

          .note {
            font-size: 13px;
            color: #5a574e;
            margin: 0 0 8px 0;
          }
          .note strong { color: #211f1b; font-weight: 500; }

          .footer {
            margin-top: 40px;
            font-size: 12px;
            color: #a09c90;
          }
          .footer a { color: #a09c90; text-decoration: underline; }

          @media (prefers-color-scheme: dark) {
            body { background-color: #0c0b09 !important; color: #ebe9e3 !important; }
            .wrap { background-color: #0c0b09 !important; }
            .brand { color: #ebe9e3 !important; }
            .brand-dot { background-color: #e3a03a !important; }
            .eyebrow { color: #8f8b7e !important; }
            .title { color: #ebe9e3 !important; }
            .lede { color: #a7a396 !important; }
            .code-block {
              background-color: #1a1814 !important;
              border-color: #2e2b24 !important;
            }
            .code { color: #f6f3ea !important; }
            .code-meta { color: #8f8b7e !important; }
            .divider { background-color: #2e2b24 !important; }
            .note { color: #a7a396 !important; }
            .note strong { color: #ebe9e3 !important; }
            .footer { color: #6f6c62 !important; }
            .footer a { color: #6f6c62 !important; }
          }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="container">
            <a href="#" class="brand"><span class="brand-dot"></span>RideFolio</a>

            <p class="eyebrow">Verification</p>
            <h1 class="title">Your sign-in code</h1>
            <p class="lede">Enter this code in RideFolio to finish signing in.</p>

            <div class="code-block">
              <div class="code">${otp}</div>
              <p class="code-meta">Expires in 10 minutes</p>
            </div>

            <hr class="divider" />

            <p class="note"><strong>Didn't request this?</strong> You can safely ignore this email — no changes will be made to your account.</p>
            <p class="note">For your security, never share this code. RideFolio will never ask for it.</p>

            <p class="footer">Sent by RideFolio · <a href="mailto:support@ridefolio.app">Help &amp; Support</a></p>
          </div>
        </div>
      </body>
    </html>
    `;
  }

  getVerificationEmail(verificationUrl: string): string {
    return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta name="color-scheme" content="light dark">
        <meta name="supported-color-schemes" content="light dark">
        <title>Verify your RideFolio email</title>
        <style>
          :root { color-scheme: light dark; }

          body {
            margin: 0;
            padding: 0;
            background-color: #fbfaf7;
            font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.55;
            -webkit-font-smoothing: antialiased;
            color: #211f1b;
          }

          .wrap { background-color: #fbfaf7; padding: 48px 20px; }
          .container { max-width: 440px; margin: 0 auto; }

          .brand {
            display: block;
            margin-bottom: 40px;
            font-size: 14px;
            font-weight: 700;
            letter-spacing: -0.1px;
            color: #211f1b;
            text-decoration: none;
          }
          .brand-dot {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 2px;
            background-color: #d99523;
            margin-right: 8px;
            vertical-align: 1px;
          }

          .eyebrow {
            font-size: 12px;
            font-weight: 500;
            letter-spacing: 0.4px;
            text-transform: uppercase;
            color: #8a8679;
            margin: 0 0 10px 0;
          }
          .title {
            font-size: 26px;
            font-weight: 600;
            line-height: 1.25;
            color: #211f1b;
            margin: 0 0 10px 0;
            letter-spacing: -0.3px;
          }
          .lede {
            font-size: 15px;
            color: #5a574e;
            margin: 0 0 28px 0;
          }

          .cta {
            display: inline-block;
            padding: 12px 22px;
            background-color: #d99523;
            color: #ffffff !important;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            font-size: 14px;
            letter-spacing: 0.1px;
          }
          .cta-meta {
            font-size: 12px;
            color: #8a8679;
            margin: 14px 0 0 0;
          }

          .fallback {
            margin-top: 28px;
          }
          .fallback-label {
            font-size: 12px;
            color: #8a8679;
            margin: 0 0 6px 0;
          }
          .fallback-url {
            display: block;
            background-color: #ffffff;
            border: 1px solid #ece7db;
            border-radius: 8px;
            padding: 12px 14px;
            font-family: 'SFMono-Regular', 'Roboto Mono', Menlo, Consolas, monospace;
            font-size: 12px;
            color: #5a574e;
            word-break: break-all;
            text-decoration: none;
          }

          .divider {
            height: 1px;
            background-color: #ece7db;
            border: 0;
            margin: 36px 0 20px 0;
          }

          .note {
            font-size: 13px;
            color: #5a574e;
            margin: 0 0 8px 0;
          }
          .note strong { color: #211f1b; font-weight: 500; }

          .footer {
            margin-top: 40px;
            font-size: 12px;
            color: #a09c90;
          }
          .footer a { color: #a09c90; text-decoration: underline; }

          @media (prefers-color-scheme: dark) {
            body { background-color: #0c0b09 !important; color: #ebe9e3 !important; }
            .wrap { background-color: #0c0b09 !important; }
            .brand { color: #ebe9e3 !important; }
            .brand-dot { background-color: #e3a03a !important; }
            .eyebrow { color: #8f8b7e !important; }
            .title { color: #ebe9e3 !important; }
            .lede { color: #a7a396 !important; }
            .cta { background-color: #e3a03a !important; color: #0c0b09 !important; }
            .cta-meta { color: #8f8b7e !important; }
            .fallback-label { color: #8f8b7e !important; }
            .fallback-url {
              background-color: #1a1814 !important;
              border-color: #2e2b24 !important;
              color: #a7a396 !important;
            }
            .divider { background-color: #2e2b24 !important; }
            .note { color: #a7a396 !important; }
            .note strong { color: #ebe9e3 !important; }
            .footer { color: #6f6c62 !important; }
            .footer a { color: #6f6c62 !important; }
          }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="container">
            <a href="#" class="brand"><span class="brand-dot"></span>RideFolio</a>

            <p class="eyebrow">Verification</p>
            <h1 class="title">Verify your email</h1>
            <p class="lede">Confirm your email address to finish setting up your RideFolio account.</p>

            <a href="${verificationUrl}" class="cta">Verify email</a>
            <p class="cta-meta">This link expires in 24 hours.</p>

            <div class="fallback">
              <p class="fallback-label">Or paste this link into your browser</p>
              <a href="${verificationUrl}" class="fallback-url">${verificationUrl}</a>
            </div>

            <hr class="divider" />

            <p class="note"><strong>Didn't sign up?</strong> You can safely ignore this email — no account will be created without verification.</p>
            <p class="note">For your security, don't forward this email to anyone.</p>

            <p class="footer">Sent by RideFolio · <a href="mailto:support@ridefolio.app">Help &amp; Support</a></p>
          </div>
        </div>
      </body>
    </html>
    `;
  }

  getChangeEmailVerification(verificationUrl: string): string {
    return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta name="color-scheme" content="light dark">
        <meta name="supported-color-schemes" content="light dark">
        <title>Confirm your new RideFolio email</title>
        <style>
          :root { color-scheme: light dark; }

          body {
            margin: 0;
            padding: 0;
            background-color: #fbfaf7;
            font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.55;
            -webkit-font-smoothing: antialiased;
            color: #211f1b;
          }

          .wrap { background-color: #fbfaf7; padding: 48px 20px; }
          .container { max-width: 440px; margin: 0 auto; }

          .brand {
            display: block;
            margin-bottom: 40px;
            font-size: 14px;
            font-weight: 700;
            letter-spacing: -0.1px;
            color: #211f1b;
            text-decoration: none;
          }
          .brand-dot {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 2px;
            background-color: #d99523;
            margin-right: 8px;
            vertical-align: 1px;
          }

          .eyebrow {
            font-size: 12px;
            font-weight: 500;
            letter-spacing: 0.4px;
            text-transform: uppercase;
            color: #8a8679;
            margin: 0 0 10px 0;
          }
          .title {
            font-size: 26px;
            font-weight: 600;
            line-height: 1.25;
            color: #211f1b;
            margin: 0 0 10px 0;
            letter-spacing: -0.3px;
          }
          .lede {
            font-size: 15px;
            color: #5a574e;
            margin: 0 0 28px 0;
          }

          .cta {
            display: inline-block;
            padding: 12px 22px;
            background-color: #d99523;
            color: #ffffff !important;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            font-size: 14px;
            letter-spacing: 0.1px;
          }
          .cta-meta {
            font-size: 12px;
            color: #8a8679;
            margin: 14px 0 0 0;
          }

          .fallback { margin-top: 28px; }
          .fallback-label {
            font-size: 12px;
            color: #8a8679;
            margin: 0 0 6px 0;
          }
          .fallback-url {
            display: block;
            background-color: #ffffff;
            border: 1px solid #ece7db;
            border-radius: 8px;
            padding: 12px 14px;
            font-family: 'SFMono-Regular', 'Roboto Mono', Menlo, Consolas, monospace;
            font-size: 12px;
            color: #5a574e;
            word-break: break-all;
            text-decoration: none;
          }

          .divider {
            height: 1px;
            background-color: #ece7db;
            border: 0;
            margin: 36px 0 20px 0;
          }

          .note {
            font-size: 13px;
            color: #5a574e;
            margin: 0 0 8px 0;
          }
          .note strong { color: #211f1b; font-weight: 500; }

          .footer {
            margin-top: 40px;
            font-size: 12px;
            color: #a09c90;
          }
          .footer a { color: #a09c90; text-decoration: underline; }

          @media (prefers-color-scheme: dark) {
            body { background-color: #0c0b09 !important; color: #ebe9e3 !important; }
            .wrap { background-color: #0c0b09 !important; }
            .brand { color: #ebe9e3 !important; }
            .brand-dot { background-color: #e3a03a !important; }
            .eyebrow { color: #8f8b7e !important; }
            .title { color: #ebe9e3 !important; }
            .lede { color: #a7a396 !important; }
            .cta { background-color: #e3a03a !important; color: #0c0b09 !important; }
            .cta-meta { color: #8f8b7e !important; }
            .fallback-label { color: #8f8b7e !important; }
            .fallback-url {
              background-color: #1a1814 !important;
              border-color: #2e2b24 !important;
              color: #a7a396 !important;
            }
            .divider { background-color: #2e2b24 !important; }
            .note { color: #a7a396 !important; }
            .note strong { color: #ebe9e3 !important; }
            .footer { color: #6f6c62 !important; }
            .footer a { color: #6f6c62 !important; }
          }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="container">
            <a href="#" class="brand"><span class="brand-dot"></span>RideFolio</a>

            <p class="eyebrow">Email change</p>
            <h1 class="title">Confirm your new email</h1>
            <p class="lede">You requested to update the email address on your RideFolio account. Confirm the change to start using this address to sign in.</p>

            <a href="${verificationUrl}" class="cta">Confirm email change</a>
            <p class="cta-meta">This link expires in 24 hours.</p>

            <div class="fallback">
              <p class="fallback-label">Or paste this link into your browser</p>
              <a href="${verificationUrl}" class="fallback-url">${verificationUrl}</a>
            </div>

            <hr class="divider" />

            <p class="note"><strong>Didn't request this change?</strong> You can safely ignore this email — your current address will stay on the account.</p>
            <p class="note">For your security, don't forward this email to anyone.</p>

            <p class="footer">Sent by RideFolio · <a href="mailto:support@ridefolio.app">Help &amp; Support</a></p>
          </div>
        </div>
      </body>
    </html>
    `;
  }
}
