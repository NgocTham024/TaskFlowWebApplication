interface FacebookResponse {
    status?: string;
    authResponse?: { accessToken?: string };
}

export interface FacebookSdk {
    init(options: { appId: string; version: string; cookie: boolean; xfbml: boolean }): void;
    login(callback: (response: FacebookResponse) => void, options: { scope: string; return_scopes: boolean }): void;
}

declare global {
    interface Window {
        FB?: FacebookSdk;
        fbAsyncInit?: () => void;
    }
}

let sdkPromise: Promise<FacebookSdk> | null = null;

export function loadFacebookSdk(): Promise<FacebookSdk> {
    const appId = import.meta.env.VITE_FACEBOOK_APP_ID?.trim();
    const version = import.meta.env.VITE_FACEBOOK_API_VERSION?.trim() || "v27.0";
    if (!appId || !/^\d+$/.test(appId)) {
        return Promise.reject(new Error("Chưa cấu hình VITE_FACEBOOK_APP_ID trong .env.local."));
    }

    if (sdkPromise) {
        return sdkPromise;
    }

    sdkPromise = new Promise<FacebookSdk>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error("Không tải được Facebook SDK. Kiểm tra mạng hoặc trình chặn quảng cáo.")), 15000);
        function initialize() {
            if (!window.FB) {
                return;
            }
            window.clearTimeout(timer);
            try {
                window.FB.init({ appId, version, cookie: false, xfbml: false });
                resolve(window.FB);
            } catch {
                reject(new Error("Không khởi tạo được Facebook SDK."));
            }
        }

        if (window.FB) {
            initialize();
            return;
        }

        window.fbAsyncInit = initialize;
        let script = document.getElementById("facebook-jssdk") as HTMLScriptElement | null;
        if (!script) {
            script = document.createElement("script");
            script.id = "facebook-jssdk";
            script.src = "https://connect.facebook.net/vi_VN/sdk.js";
            script.async = true;
            script.defer = true;
            script.onerror = () => {
                window.clearTimeout(timer);
                reject(new Error("Không tải được Facebook SDK."));
            };
            document.head.appendChild(script);
        }
    });
    return sdkPromise;
}
