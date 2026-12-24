import crypto from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(bytes: Buffer): string {
    let bits = 0;
    let value = 0;
    let output = "";
    for (const byte of bytes) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) output += ALPHABET[(value << (5 - bits)) & 31];
    return output;
}

function base32Decode(secret: string): Buffer {
    const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
    let bits = 0;
    let value = 0;
    const bytes: number[] = [];
    for (const char of clean) {
        const idx = ALPHABET.indexOf(char);
        if (idx === -1) continue;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return Buffer.from(bytes);
}

/** Generates a base32 TOTP secret (160 bits by default). */
export function generateTotpSecret(length = 20): string {
    return base32Encode(crypto.randomBytes(length));
}

/** RFC 6238 compatible 6-digit code (30 second step, SHA-1). */
export function generateTotp(secret: string, stepOffset = 0): string {
    const key = base32Decode(secret);
    if (key.length === 0) return "";
    const counter = Math.floor(Date.now() / 1000 / 30) + stepOffset;
    const buffer = Buffer.alloc(8);
    buffer.writeUInt32BE(0, 0);
    buffer.writeUInt32BE(counter, 4);
    const hmac = crypto.createHmac("sha1", key).update(buffer).digest();
    const offset = hmac[hmac.length - 1]! & 0x0f;
    const binary =
        ((hmac[offset]! & 0x7f) << 24) |
        (hmac[offset + 1]! << 16) |
        (hmac[offset + 2]! << 8) |
        hmac[offset + 3]!;
    return String(binary % 1_000_000).padStart(6, "0");
}

/** Verifies a code allowing one step of clock drift in either direction. */
export function verifyTotp(secret: string, code: string): boolean {
    const clean = code.replace(/\D/g, "");
    if (clean.length !== 6) return false;
    for (const offset of [-1, 0, 1]) {
        if (generateTotp(secret, offset) === clean) return true;
    }
    return false;
}

export function buildOtpauthUrl(secret: string, email: string, issuer = "AvailCore"): string {
    const label = encodeURIComponent(`${issuer}:${email}`);
    const params = new URLSearchParams({
        secret,
        issuer,
        algorithm: "SHA1",
        digits: "6",
        period: "30",
    });
    return `otpauth://totp/${label}?${params.toString()}`;
}
