import {
    getAccessToken,
    setAccessToken,
    clearAccessToken,
} from "./tokenStorage";

const API_URL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

interface ErrorResponse {
    message?: string;
    errors?: Record<string, string[]>;
}

interface RefreshResponse {
    accessToken: string;
    expiresAt: string;
}

let refreshPromise: Promise<boolean> | null = null;

async function readError(response: Response): Promise<string> {
    let message = "Có lỗi xảy ra khi gọi API.";
    try {
        const data: ErrorResponse = await response.json();
        if (data.message) {
            message = data.message;
        }
        if (data.errors) {
            const details = Object.values(data.errors).flat();
            if (details.length > 0) {
                message = details.join("\n");
            }
        }
    } catch {
        message = `Yêu cầu thất bại, mã HTTP ${response.status}.`;
    }
    return message;
}

async function performRefresh(): Promise<boolean> {
    const response = await fetch(`${API_URL}/auth/refresh-token`, {
        method: "POST",
        credentials: "include",
    });

    if (!response.ok) {
        if (response.status === 401) {
            clearAccessToken();
        }

        return false;
    }
    const data: RefreshResponse = await response.json();

    if (!data.accessToken) {
        clearAccessToken();
        return false;
    }
    setAccessToken(data.accessToken);
    return true;
}

export async function refreshSession(): Promise<boolean> {
    if (refreshPromise === null) {
        refreshPromise = performRefresh();
    }
    try {
        const result = await refreshPromise;
        return result;
    } finally {
        refreshPromise = null;
    }
}

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {},
    requiresAuth: boolean = true
): Promise<T> {
    async function sendRequest(): Promise<Response> {
        const headers = new Headers(options.headers);
        if (options.body && !(options.body instanceof FormData)) {
            headers.set("Content-Type", "application/json");
        }
        if (requiresAuth) {
            const token = getAccessToken();
            if (token) {
                headers.set("Authorization", `Bearer ${token}`);
            }
        }
        return fetch(`${API_URL}${path}`, {
            ...options,headers,credentials: "include",
        });
    }
    let response = await sendRequest();
    // chỉ thử làm mới phiên một lần khi api yêu cầu đăng nhập
    if (requiresAuth && response.status === 401) {
        const refreshed = await refreshSession();
        if (refreshed) {
            response = await sendRequest();
        }
    }
    if (!response.ok) {
        const message = await readError(response);
        throw new ApiError(message, response.status);
    }
    // api cập nhật hoặc xóa có thể không trả body
    if (response.status === 204) {
        return undefined as T;
    }
    const data: T = await response.json();
    return data;
}