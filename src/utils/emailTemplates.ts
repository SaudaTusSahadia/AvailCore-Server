/**
 * Branded transactional email templates for AvailCore.
 * Table-based, inline CSS so they render consistently in Gmail, Outlook and Apple Mail.
 */

const BRAND = {
    navy: "#061326",
    blue: "#1d4ed8",
    blueSoft: "#eff6ff",
    blueLine: "#c7d7fe",
    ink: "#0f172a",
    muted: "#5b6b84",
    line: "#e3e9f2",
    canvas: "#f4f7fb",
    success: "#047857",
};

export interface EmailTemplate {
    subject: string;
    html: string;
    text: string;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function greetingName(name?: string): string {
    const first = (name ?? "").trim().split(/\s+/)[0];
    return first || "there";
}

interface MailLayoutInput {
    preheader: string;
    eyebrow: string;
    heading: string;
    intro: string;
    code: string;
    expiryLabel: string;
    hint: string;
    securityNote: string;
    accent?: string;
}

function renderLayout(input: MailLayoutInput): string {
    const accent = input.accent ?? BRAND.blue;
    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(input.heading)}</title>
</head>
<body style="margin:0;padding:0;width:100%;background:${BRAND.canvas};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.ink};">
  <div style="display:none;font-size:1px;color:${BRAND.canvas};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(input.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.canvas};margin:0;padding:0;width:100%;">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;margin:0 auto;background:#ffffff;border:1px solid ${BRAND.line};border-radius:20px;overflow:hidden;box-shadow:0 12px 32px rgba(6,19,38,0.08);">
          <!-- Header -->
          <tr>
            <td style="background:${BRAND.navy};padding:22px 32px;" align="left">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#60a5fa;margin-right:8px;vertical-align:middle;"></span>AvailCore
                  </td>
                  <td align="right" style="font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#93c5fd;white-space:nowrap;">Home services</td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Blueprint accent bar -->
          <tr>
            <td style="height:4px;background:${accent};font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:36px 32px 28px 32px;">
              <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${accent};">${escapeHtml(input.eyebrow)}</p>
              <h1 style="margin:0 0 12px 0;font-size:26px;line-height:1.22;font-weight:800;letter-spacing:-0.02em;color:${BRAND.ink};">${escapeHtml(input.heading)}</h1>
              <p style="margin:0;font-size:15px;line-height:1.65;color:${BRAND.muted};">${input.intro}</p>

              <!-- OTP code -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 18px 0;">
                <tr>
                  <td align="center" style="background:${BRAND.blueSoft};border:1px dashed ${BRAND.blueLine};border-radius:16px;padding:22px 12px;">
                    <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${BRAND.muted};">Your 6-digit code</p>
                    <p style="margin:0;font-size:38px;line-height:1.1;font-weight:800;letter-spacing:0.32em;color:${BRAND.navy};font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;padding-left:0.32em;">${escapeHtml(input.code)}</p>
                    <p style="margin:10px 0 0 0;font-size:12px;color:${BRAND.muted};">${escapeHtml(input.expiryLabel)}</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:${BRAND.muted};">${escapeHtml(input.hint)}</p>

              <!-- Security note -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;">
                <tr>
                  <td style="background:#f8fafc;border-left:3px solid ${accent};border-radius:10px;padding:14px 16px;">
                    <p style="margin:0;font-size:13px;line-height:1.6;color:${BRAND.muted};">
                      <strong style="color:${BRAND.ink};font-weight:700;">Security note:</strong> ${escapeHtml(input.securityNote)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Help row -->
          <tr>
            <td style="padding:0 32px 30px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${BRAND.line};">
                <tr>
                  <td style="padding-top:18px;font-size:13px;line-height:1.6;color:${BRAND.muted};">
                    Need a hand? Reply to this email or write to
                    <a href="mailto:support@availcore.com" style="color:${BRAND.blue};font-weight:600;text-decoration:none;">support@availcore.com</a>.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid ${BRAND.line};padding:20px 32px;" align="left">
              <p style="margin:0 0 4px 0;font-size:12px;font-weight:700;color:${BRAND.ink};">AvailCore</p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:${BRAND.muted};">
                Trusted home services in Dhaka, Bangladesh · Gulshan Avenue, Dhaka 1212
              </p>
              <p style="margin:8px 0 0 0;font-size:11px;line-height:1.6;color:#8a97ab;">
                This is an automated message about your AvailCore account. Please do not share this code with anyone.
              </p>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0 0;font-size:11px;color:#8a97ab;">© ${new Date().getFullYear()} AvailCore. All rights reserved.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function verificationEmailTemplate(params: { name?: string | undefined; code: string; expiresMinutes: number }): EmailTemplate {
    const name = escapeHtml(greetingName(params.name));
    const expiryLabel = `This code expires in ${params.expiresMinutes} minutes.`;
    const subject = `${params.code} is your AvailCore verification code`;

    const html = renderLayout({
        preheader: `Use code ${params.code} to verify your AvailCore email. It expires in ${params.expiresMinutes} minutes.`,
        eyebrow: "Verify your email",
        heading: "Welcome to AvailCore",
        intro: `Hi ${name}, thanks for creating an account. Enter the code below to verify your email address and finish setting up your account.`,
        code: params.code,
        expiryLabel,
        hint: "Type this code into the verification screen. If the screen has closed, you can request a fresh code from the sign-in page.",
        securityNote:
            "AvailCore will never ask for this code by phone, chat or email reply. If you did not create an account, you can ignore this message.",
        accent: BRAND.blue,
    });

    const text = [
        `Hi ${greetingName(params.name)},`,
        "",
        `Your AvailCore verification code is: ${params.code}`,
        `${expiryLabel}`,
        "",
        "Enter this code on the verification screen to activate your account.",
        "AvailCore will never ask for this code by phone, chat or email reply.",
        "If you did not create an account, you can ignore this message.",
        "",
        "Need help? support@availcore.com",
        "AvailCore · Gulshan Avenue, Dhaka 1212, Bangladesh",
    ].join("\n");

    return { subject, html, text };
}

export function passwordResetEmailTemplate(params: { name?: string | undefined; code: string; expiresMinutes: number }): EmailTemplate {
    const name = escapeHtml(greetingName(params.name));
    const expiryLabel = `This code expires in ${params.expiresMinutes} minutes.`;
    const subject = `${params.code} is your AvailCore password reset code`;

    const html = renderLayout({
        preheader: `Reset your AvailCore password with code ${params.code}. It expires in ${params.expiresMinutes} minutes.`,
        eyebrow: "Password reset",
        heading: "Reset your password",
        intro: `Hi ${name}, we received a request to reset the password for your AvailCore account. Enter the code below on the reset page to choose a new password.`,
        code: params.code,
        expiryLabel,
        hint: "For your safety, this code can only be used once. After you set a new password, all other sessions will be signed out.",
        securityNote:
            "If you did not ask to reset your password, ignore this email — your current password will stay the same. Consider changing it if you notice unusual activity.",
        accent: "#d97706",
    });

    const text = [
        `Hi ${greetingName(params.name)},`,
        "",
        `Your AvailCore password reset code is: ${params.code}`,
        `${expiryLabel}`,
        "",
        "Enter this code on the reset page to choose a new password. It can only be used once.",
        "If you did not request a password reset, ignore this email — your password will not change.",
        "",
        "Need help? support@availcore.com",
        "AvailCore · Gulshan Avenue, Dhaka 1212, Bangladesh",
    ].join("\n");

    return { subject, html, text };
}
