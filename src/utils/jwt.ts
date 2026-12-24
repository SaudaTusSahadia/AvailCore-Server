import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";

const createToken = (payload: JwtPayload, secret: string, { expiresIn }: SignOptions) => {
    const token = jwt.sign(payload, secret, { expiresIn: expiresIn! });
    return token;
};

const vefifyToken = (token: string, secret: string) => {
    try {
        const decoded = jwt.verify(token, secret);
        if (typeof decoded === "string") {
            return { success: false as const, message: "Invalid token payload" };
        }
        return {
            success: true as const,
            data: decoded,
        };
    } catch (error: unknown) {
        return {
            success: false as const,
            message: error instanceof Error ? error.message : "Invalid token",
            error,
        };
    }
};

const decodedToken = (token: string) => {
    return jwt.decode(token);
};

/** Alias used by newer modules. */
const verifyToken = vefifyToken;

export const jwtUtils = {
    createToken,
    vefifyToken,
    verifyToken,
    decodedToken,
};
