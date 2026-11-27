import { apiRequest } from "./apiClient";
import {
    setAccessToken,
    clearAccessToken,
} from "./tokenStorage";

export interface RegisterRequest {
    username: string;
    email: string;
    password: string;
    phone?: string;
}

export interface RegisterResponse {
    message: string;
    emailSent?: boolean;
    emailError?: string | null;
}

export interface LoginResponse {
    requiresTwoFactor: boolean;
    challengeToken?: string;
    accessToken?: string;
    accessTokenExpiration?: string;
    message?: string;
}

export interface CurrentUser {
    userId: number;
    username: string;
    email: string;
    phone: string | null;
    fullName: string | null;
    avatar: string | null;
    isEmailVerified: number;
    twoFactorEnabled: number;
}

export interface UpdateProfileRequest {
    username?: string;
    phone?: string;
    fullName?: string;
}

export interface UpdateProfileResponse {
    message: string;
    user: {
        userId: number;
        username: string;
        email: string;
        phone: string | null;
        fullName: string | null;
        avatar: string | null;
        isEmailVerified: number;
        twoFactorEnabled: number;
    };
}

export interface UploadAvatarResponse {
    message: string;
    avatar: string;
}

export async function registerAccount(data: RegisterRequest): Promise<RegisterResponse> {
    return apiRequest<RegisterResponse>("/auth/register",
        {
            method: "POST",
            body: JSON.stringify(data),
        }, false
    );
}

export async function loginAccount(emailOrUsername: string, password: string): Promise<LoginResponse> {
    const result = await apiRequest<LoginResponse>("/auth/login",
        {
            method: "POST",
            body: JSON.stringify({
                emailOrUsername,
                password,
            }),
        }, false
    );

    if (result.accessToken) {
        setAccessToken(result.accessToken);
    }

    return result;
}

export async function verifyLoginOtp(challengeToken: string, code: string): Promise<LoginResponse> {
    const result = await apiRequest<LoginResponse>("/auth/login/2fa",
        {
            method: "POST",
            body: JSON.stringify({
                challengeToken,
                code,
            }),
        }, false
    );

    if (result.accessToken) {
        setAccessToken(result.accessToken);
    }

    return result;
}

export async function getCurrentUser(): Promise<CurrentUser> {
    return apiRequest<CurrentUser>("/auth/me");
}

export interface TwoFactorSetup {
    qrCodeBase64: string;
    manualEntryKey: string;
}

export function setupTwoFactor(): Promise<TwoFactorSetup> {
    return apiRequest("/auth/2fa/setup", { method: "POST", cache: "no-store" });
}

export function verifyTwoFactor(code: string): Promise<{ message: string }> {
    return apiRequest("/auth/2fa/verify", {
        method: "POST",
        body: JSON.stringify({ code }),
    });
}

export function disableTwoFactor(password: string, code: string): Promise<{ message: string }> {
    return apiRequest("/auth/2fa/disable", {
        method: "POST",
        body: JSON.stringify({ password, code }),
    });
}

/** Cập nhật thông tin profile (username, phone, fullName) */
export async function updateProfileApi(data: UpdateProfileRequest): Promise<UpdateProfileResponse> {
    return apiRequest<UpdateProfileResponse>("/auth/me", {
        method: "PUT",
        body: JSON.stringify(data),
    });
}

/** Upload ảnh đại diện — gửi multipart/form-data */
export async function uploadAvatarApi(file: File): Promise<UploadAvatarResponse> {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<UploadAvatarResponse>("/auth/me/avatar", {
        method: "POST",
        body: formData,
    });
}

/** Xóa ảnh đại diện */
export async function deleteAvatarApi(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/auth/me/avatar", {
        method: "DELETE",
    });
}

export async function logoutAccount(): Promise<void> {
    await apiRequest("/auth/logout",
        {
            method: "POST",
        },
        false
    );
    clearAccessToken();
}

export interface ResendVerificationResponse {
    message: string;
}

export async function resendVerificationEmail(email: string): Promise<ResendVerificationResponse> {
    return apiRequest<ResendVerificationResponse>("/auth/resend-verification",
        {
            method: "POST",
            body: JSON.stringify({
                email,
            }),
        }, false
    );
}

export async function loginWithGoogle(idToken: string): Promise<LoginResponse> {
    const result = await apiRequest<LoginResponse>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ idToken }),
    }, false);

    if (result.accessToken) {
        setAccessToken(result.accessToken);
    }

    return result;
}

export async function loginWithGoogleCode(code: string): Promise<LoginResponse> {
    const result = await apiRequest<LoginResponse>("/auth/google/code", {
        method: "POST",
        headers: {
            "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ code }),
    }, false);

    if (result.accessToken) {
        setAccessToken(result.accessToken);
    }

    return result;
}

export async function loginWithFacebook(accessToken: string): Promise<LoginResponse> {
    const result = await apiRequest<LoginResponse>("/auth/facebook", {
        method: "POST",
        headers: { "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ accessToken }),
    }, false);

    if (result.accessToken) {
        setAccessToken(result.accessToken);
    }
    return result;
}
