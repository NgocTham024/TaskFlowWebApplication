interface FacebookResponse {
    status?: string;
    authResponse?: { accessToken?: string };
}

interface FacebookInitOptions {
    appId: string;
    version: string;
    cookie: boolean;
    xfbml: boolean;
    /**
     * Tắt FedCM của Facebook SDK.
     * Nếu để mặc định, FB.login() sẽ thử FedCM trước rồi mới mở popup,
     * khiến popup đăng nhập bị trễ vài giây.
     */
    fedCM?: boolean;
}

export interface FacebookSdk {
    init(options: FacebookInitOptions): void;
    login(
        callback: (response: FacebookResponse) => void,
        options?: { scope?: string; return_scopes?: boolean }
    ): void;
}

declare global {
    interface Window {
        FB?: FacebookSdk;
        fbAsyncInit?: () => void;
    }
}

const SDK_SCRIPT_ID = "facebook-jssdk";
const SDK_TIMEOUT_MS = 12000;

let sdkPromise: Promise<FacebookSdk> | null = null;

function readConfig() {
    return {
        appId: import.meta.env.VITE_FACEBOOK_APP_ID?.trim(),
        version: import.meta.env.VITE_FACEBOOK_API_VERSION?.trim() || "v27.0",
    };
}

export function loadFacebookSdk(): Promise<FacebookSdk> {
    const { appId, version } = readConfig();
    if (!appId || !/^\d+$/.test(appId)) {
        return Promise.reject(new Error("Chưa cấu hình VITE_FACEBOOK_APP_ID trong .env.local."));
    }

    if (sdkPromise) {
        return sdkPromise;
    }

    sdkPromise = new Promise<FacebookSdk>((resolve, reject) => {
        let settled = false;

        const timer = window.setTimeout(() => {
            fail(new Error("Không tải được Facebook SDK. Kiểm tra mạng hoặc trình chặn quảng cáo."));
        }, SDK_TIMEOUT_MS);

        function fail(error: Error) {
            if (settled) {
                return;
            }
            settled = true;
            window.clearTimeout(timer);
            // Xoá script lỗi để lần thử lại có thể tạo mới.
            document.getElementById(SDK_SCRIPT_ID)?.remove();
            // Cho phép lần bấm sau tải lại SDK thay vì giữ promise lỗi mãi mãi.
            sdkPromise = null;
            reject(error);
        }

        function initialize() {
            if (settled) {
                return;
            }

            const sdk = window.FB;
            if (!sdk) {
                // script đã load nhưng SDK chưa sẵn sàng; để timeout xử lý.
                return;
            }

            try {
                sdk.init({
                    appId,
                    version,
                    cookie: false,
                    xfbml: false,
                    // Mở popup ngay, bỏ qua bước dò FedCM (nguyên nhân gây trễ ~3-4s).
                    fedCM: false,
                });
                settled = true;
                window.clearTimeout(timer);
                resolve(sdk);
            } catch {
                fail(new Error("Không khởi tạo được Facebook SDK."));
            }
        }

        if (window.FB) {
            initialize();
            return;
        }

        window.fbAsyncInit = initialize;

        let script = document.getElementById(SDK_SCRIPT_ID) as HTMLScriptElement | null;
        if (!script) {
            script = document.createElement("script");
            script.id = SDK_SCRIPT_ID;
            script.src = "https://connect.facebook.net/vi_VN/sdk.js";
            script.async = true;
            script.defer = true;
            document.head.appendChild(script);
        }

        const currentScript = script;
        currentScript.addEventListener("error", () => {
            // Xoá script lỗi để lần thử lại có thể tạo mới.
            currentScript.remove();
            fail(new Error("Không tải được Facebook SDK."));
        }, { once: true });
    });

    return sdkPromise;
}
