interface GoogleCodeResponse {
    code?: string;
    error?: string;
}

export interface GoogleCodeClient {
    requestCode(): void;
}

interface GoogleOAuthApi {
    initCodeClient(options: {
        client_id: string;
        scope: string;
        ux_mode: "popup";
        select_account: boolean;
        include_granted_scopes: boolean;
        callback: (response: GoogleCodeResponse) => void;
        error_callback: (error: { type: string }) => void;
    }): GoogleCodeClient;
}

declare global {
    interface Window {
        google?: {
            accounts: {
                oauth2: GoogleOAuthApi;
            };
        };
    }
}

let scriptRequest: Promise<GoogleOAuthApi> | null = null;

async function loadGoogleOAuth(): Promise<GoogleOAuthApi> {
    if (window.google?.accounts.oauth2) {
        return window.google.accounts.oauth2;
    }

    if (scriptRequest !== null) {
        return scriptRequest;
    }

    scriptRequest = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client?hl=vi";
        script.async = true;
        script.defer = true;

        const timer = window.setTimeout(() => {
            script.remove();
            scriptRequest = null;
            reject(new Error("Không tải được Google. Kiểm tra mạng hoặc trình chặn quảng cáo."));
        }, 15000);

        script.onload = () => {
            window.clearTimeout(timer);
            const oauth = window.google?.accounts.oauth2;
            if (!oauth) {
                script.remove();
                scriptRequest = null;
                reject(new Error("Google OAuth chưa sẵn sàng."));
                return;
            }

            resolve(oauth);
        };

        script.onerror = () => {
            window.clearTimeout(timer);
            script.remove();
            scriptRequest = null;
            reject(new Error("Không tải được thư viện đăng nhập Google."));
        };

        document.head.appendChild(script);
    });

    return scriptRequest;
}

export async function createGoogleCodeClient(
    onCode: (code: string) => void,
    onError: (message: string) => void
): Promise<GoogleCodeClient> {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
    if (!clientId || !clientId.endsWith(".apps.googleusercontent.com")) {
        throw new Error("Chưa cấu hình VITE_GOOGLE_CLIENT_ID hợp lệ. Hãy kiểm tra .env.local và chạy lại frontend.");
    }

    const oauth = await loadGoogleOAuth();
    return oauth.initCodeClient({
        client_id: clientId,
        scope: "openid email profile",
        ux_mode: "popup",
        select_account: true,
        include_granted_scopes: false,
        callback: (response) => {
            if (response.error || !response.code) {
                onError("Google chưa cấp quyền đăng nhập. Bạn có thể thử lại.");
                return;
            }

            onCode(response.code);
        },
        error_callback: (error) => {
            if (error.type === "popup_closed") {
                onError("Bạn đã đóng cửa sổ Google trước khi hoàn tất đăng nhập.");
            } else if (error.type === "popup_failed_to_open") {
                onError("Trình duyệt chặn cửa sổ Google. Hãy cho phép popup cho trang này rồi thử lại.");
            } else {
                onError("Không mở được đăng nhập Google. Vui lòng thử lại.");
            }
        },
    });
}
