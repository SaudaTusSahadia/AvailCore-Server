export interface UpdateProfileBody {
    name?: string;
    phone?: string;
    address?: string;
    image?: string;
}

export interface ChangePasswordBody {
    currentPassword: string;
    newPassword: string;
}

export interface TotpCodeBody {
    code: string;
}

export interface TotpSetupResult {
    secret: string;
    otpauthUrl: string;
    issuer: string;
    account: string;
}
