import nodemailer, { type Transporter } from "nodemailer";

import { envVars } from "../config/env";

export interface SendMailInput {
    to: string;
    subject: string;
    html: string;
    text: string;
}

export interface SendMailResult {
    /** True when the SMTP server accepted the message. */
    delivered: boolean;
    /** True when SMTP is not configured and sending was skipped. */
    skipped: boolean;
    error?: string;
}

let transporter: Transporter | null = null;
let verified = false;

/** True when SMTP credentials (Gmail app password or another SMTP provider) are configured. */
export function isEmailConfigured(): boolean {
    const smtp = envVars.EMAIL_SENDER;
    return Boolean(smtp.SMTP_USER && smtp.SMTP_PASS);
}

function fromAddress(): string {
    const smtp = envVars.EMAIL_SENDER;
    if (smtp.SMTP_FROM) return smtp.SMTP_FROM;
    return `AvailCore <${smtp.SMTP_USER}>`;
}

function getTransporter(): Transporter {
    if (transporter) return transporter;
    const smtp = envVars.EMAIL_SENDER;
    const port = Number(smtp.SMTP_PORT) || 465;
    const host = smtp.SMTP_HOST || "smtp.gmail.com";
    transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465, // 465 = implicit TLS (Gmail app password), 587 = STARTTLS
        auth: {
            user: smtp.SMTP_USER,
            pass: smtp.SMTP_PASS,
        },
        connectionTimeout: 12_000,
        greetingTimeout: 12_000,
        socketTimeout: 20_000,
    });
    return transporter;
}

/**
 * Sends a transactional email through SMTP. Never throws: callers decide whether
 * missing/failed delivery should expose a development fallback code.
 */
export async function sendMail(input: SendMailInput): Promise<SendMailResult> {
    if (!isEmailConfigured()) {
        return { delivered: false, skipped: true };
    }
    try {
        const mailer = getTransporter();
        if (!verified) {
            // Fail fast on bad credentials instead of waiting for a send timeout.
            await mailer.verify();
            verified = true;
        }
        await mailer.sendMail({
            from: fromAddress(),
            to: input.to,
            subject: input.subject,
            html: input.html,
            text: input.text,
        });
        return { delivered: true, skipped: false };
    } catch (error) {
        // Reset the transport so a later attempt can recover (e.g. after fixing credentials).
        verified = false;
        transporter = null;
        const message = error instanceof Error ? error.message : "Unknown SMTP error";
        console.error(`[mail] Failed to send "${input.subject}" to ${input.to}: ${message}`);
        return { delivered: false, skipped: false, error: message };
    }
}

/**
 * The 6-digit code is returned in API responses only when an email was not delivered
 * and the server is not running in production. This keeps local demos working without
 * SMTP while never leaking codes from production responses.
 */
export function exposesDevCode(result: SendMailResult): boolean {
    return !result.delivered && envVars.NODE_ENV !== "production";
}
