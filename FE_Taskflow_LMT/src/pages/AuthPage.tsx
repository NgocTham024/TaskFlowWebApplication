import { useEffect, useRef, useState } from "react";
import type { FormEvent, InputHTMLAttributes } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, Check, Eye, EyeOff } from "lucide-react";
import "./AuthPage.css";
import PublicNavbar from "../components/PublicNavbar";
import GoogleSignInButton from "../components/GoogleSignInButton";
import {
    loginAccount,
    loginWithGoogleCode,
    loginWithFacebook,
    registerAccount,
    verifyLoginOtp,
} from "../services/authApi";
import { loadFacebookSdk } from "../services/facebookIdentity";
import type { FacebookSdk } from "../services/facebookIdentity";
import { setAccessToken } from "../services/tokenStorage";
import { ensureBackendSession } from "../services/backendSession";


import { setBackendUser } from "../extension/store";
type AuthMode = "login" | "register";

const REMEMBER_KEY = "taskflow.remembered-identifier";
function isValidEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function readRememberedIdentifier() {
    try {
        return localStorage.getItem(REMEMBER_KEY) ?? "";
    } catch {
        return "";
    }
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
}

function Field({ label, type, ...props }: FieldProps) {
    const id = `auth-${props.name}`;
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    return (
        <div className="auth-field">
            <label htmlFor={id}>{label}</label>
            <div className="auth-input-wrap">
                <input
                    {...props}
                    id={id}
                    type={isPassword ? (showPassword ? "text" : "password") : type}
                    required
                />
                {isPassword && (
                    <button
                        type="button"
                        className="auth-eye-btn"
                        style={{
                            position: "absolute",
                            top: "50%",
                            right: "16px",
                            transform: "translateY(-50%)",
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            padding: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#727772",
                            zIndex: 2,
                        }}
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                )}
            </div>
        </div>
    );
}
function AuthIllustration() {
    const columns = [
        { x: 155, label: "Done", color: "#b7e3ca" },
        { x: 275, label: "Plan", color: "#ffd7b9" },
        { x: 395, label: "Review", color: "#d9ceef" },
    ];

    const people = [
        {
            x: 180,
            y: 250,
            shirt: "#7bcbd0",
            skin: "#bb8167",
            hair: "#273950",
        },
        {
            x: 290,
            y: 238,
            shirt: "#7daed4",
            skin: "#efb38c",
            hair: "#ac7046",
        },
        {
            x: 400,
            y: 258,
            shirt: "#efa79b",
            skin: "#b47b65",
            hair: "#27354b",
        },
        {
            x: 510,
            y: 210,
            shirt: "#86c99a",
            skin: "#edb18c",
            hair: "#263b54",
        },
    ];

    return (
        <svg
            viewBox="0 0 640 450"
            role="img"
            aria-label="Đội nhóm cộng tác trên bảng công việc TaskFlow"
        >
            <rect
                x="300"
                y="70"
                width="280"
                height="265"
                rx="10"
                fill="#ffffff"
                opacity=".8"
            />
            <path
                d="M310 70h260a10 10 0 0 1 10 10v14H300V80a10 10 0 0 1 10-10Z"
                fill="#a3dfba"
            />
            {[130, 170, 210, 250, 290].map((y) => (
                <path
                    key={y}
                    d={`M320 ${y}h240`}
                    stroke="#e6ebef"
                    strokeWidth="2"
                />
            ))}
            <rect x="470" y="145" width="80" height="13" rx="4" fill="#a8dcca" />
            <rect x="490" y="185" width="70" height="13" rx="4" fill="#efb0a6" />
            <rect x="450" y="265" width="110" height="13" rx="4" fill="#c9b6e3" />
            <rect
                x="75"
                y="30"
                width="445"
                height="325"
                rx="12"
                fill="#ffffff"
                stroke="#e3e8ef"
            />
            <path
                d="M87 30h421a12 12 0 0 1 12 12v16H75V42a12 12 0 0 1 12-12Z"
                fill="#a18dc8"
            />
            <circle cx="94" cy="44" r="4" fill="#f0acb3" />
            <circle cx="108" cy="44" r="4" fill="#f5d69e" />
            <circle cx="122" cy="44" r="4" fill="#a1d9b8" />

            <rect x="76" y="58" width="75" height="296" fill="#f5f7fb" />
            <rect x="87" y="72" width="12" height="12" rx="3" fill="#278fc4" />
            <path
                d="m90 78 2 2 4-5"
                fill="none"
                stroke="#fff"
                strokeWidth="2"
            />
            <text x="104" y="82" fontSize="9" fill="#506479">
                TaskFlow
            </text>
            <text x="168" y="82" fontSize="12" fill="#344454">
                Quản lý công việc
            </text>

            {[110, 132, 154, 176, 198, 220].map((y, index) => (
                <g key={y}>
                    <circle
                        cx="91"
                        cy={y}
                        r="3"
                        fill={index === 1 ? "#5f9ccc" : "#d4dce6"}
                    />
                    <rect
                        x="101"
                        y={y - 2}
                        width="36"
                        height="4"
                        rx="2"
                        fill={index === 1 ? "#8db5da" : "#dce2ea"}
                    />
                </g>
            ))}

            {columns.map((column) => (
                <g key={column.label}>
                    <rect
                        x={column.x}
                        y="100"
                        width="110"
                        height="235"
                        rx="7"
                        fill={column.color}
                        fillOpacity=".6"
                    />
                    <rect
                        x={column.x}
                        y="100"
                        width="110"
                        height="30"
                        rx="7"
                        fill={column.color}
                    />
                    <text
                        x={column.x + 12}
                        y="120"
                        fontSize="13"
                        fill="#42515d"
                    >
                        {column.label}
                    </text>

                    {[140, 195, 250, 305].map((y) => (
                        <g key={y}>
                            <rect
                                x={column.x + 7}
                                y={y}
                                width="96"
                                height="43"
                                rx="4"
                                fill="#ffffff"
                            />
                            <rect
                                x={column.x + 14}
                                y={y + 9}
                                width="72"
                                height="4"
                                rx="2"
                                fill="#dce2e7"
                            />
                            <rect
                                x={column.x + 14}
                                y={y + 18}
                                width="48"
                                height="4"
                                rx="2"
                                fill="#e9edf0"
                            />
                            <circle
                                cx={column.x + 87}
                                cy={y + 33}
                                r="5"
                                fill="#a5bdab"
                            />
                        </g>
                    ))}
                </g>
            ))}
            {people.map((person) => (
                <g
                    key={person.x}
                    transform={`translate(${person.x}, ${person.y})`}
                >
                    <path
                        d="M-35 103q4-48 35-48t35 48v40h-70Z"
                        fill={person.shirt}
                    />
                    <rect
                        x="-8"
                        y="40"
                        width="16"
                        height="23"
                        rx="5"
                        fill={person.skin}
                    />
                    <ellipse cx="0" cy="24" rx="21" ry="27" fill={person.skin} />
                    <path
                        d="M-21 29q-10-39 19-39 29 0 24 34l-7-4-2-18q-18 8-29-2l2 28Z"
                        fill={person.hair}
                    />
                    <circle cx="-7" cy="25" r="1.5" fill="#374151" />
                    <circle cx="8" cy="25" r="1.5" fill="#374151" />
                    <path
                        d="m0 27-2 9 4 1m-8 6q7 5 13-1"
                        fill="none"
                        stroke="#98634f"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                    <path
                        d="m-27 83-9 30 30 8m34-38 10 29-24 9"
                        fill="none"
                        stroke={person.skin}
                        strokeWidth="12"
                        strokeLinecap="round"
                    />
                </g>
            ))}
            <path d="m218 352 72 1-13 54h-74Z" fill="#335f80" />
            <ellipse cx="248" cy="379" rx="5" ry="6" fill="#89b8d8" />
            <rect x="198" y="405" width="103" height="6" rx="3" fill="#294b65" />

            <rect x="350" y="213" width="57" height="57" rx="13" fill="#fff" />
            <rect x="360" y="223" width="37" height="37" rx="7" fill="#258ec0" />
            <rect x="367" y="230" width="8" height="23" rx="2" fill="#fff" />
            <rect x="382" y="230" width="8" height="15" rx="2" fill="#fff" />
            <rect x="23" y="267" width="108" height="49" rx="13" fill="#fff" />
            <rect x="35" y="279" width="25" height="25" rx="6" fill="#90cdaa" />
            <path
                d="m41 291 5 5 9-11"
                fill="none"
                stroke="#fff"
                strokeWidth="3"
            />
            <text x="70" y="298" fontSize="23" fill="#233040">Plan</text>

            <rect x="341" y="390" width="176" height="49" rx="13" fill="#fff" />
            <rect x="354" y="402" width="26" height="26" rx="6" fill="#a18ac7" />
            <path
                d="m360 414 5 5 9-11"
                fill="none"
                stroke="#fff"
                strokeWidth="3"
            />
            <text x="391" y="422" fontSize="25" fill="#233040">Review</text>
        </svg>
    );
}

function SuccessPopup({
    onStart,
    onClose,
    message,
}: {
    message: string;
    onStart: () => void;
    onClose: () => void;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousOverflow = document.body.style.overflow;

        dialog?.showModal();
        document.body.style.overflow = "hidden";

        return () => {
            dialog?.close();
            document.body.style.overflow = previousOverflow;
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="auth-success"
            aria-labelledby="auth-success-title"
            onCancel={onClose}
        >
            <h2 id="auth-success-title">
                <span className="auth-success-check">
                    <Check size={30} aria-hidden="true" />
                </span>
                Đăng ký thành công
            </h2>

            <p className="auth-notice">{message}</p>

            <button
                type="button"
                className="auth-primary"
                onClick={onStart}
                autoFocus
            >
                Đến trang đăng nhập
            </button>
        </dialog>
    );
}

export default function AuthPage({ mode }: { mode: AuthMode }) {
    const navigate = useNavigate();
    const isRegister = mode === "register";

    const [remembered] = useState(readRememberedIdentifier);

    const [values, setValues] = useState({
        name: "",
        identifier: isRegister ? "" : remembered,
        password: "",
        confirm: "",
    });

    const [remember, setRemember] = useState(Boolean(remembered));
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);
    const [challengeToken, setChallengeToken] = useState("");
    const [otp, setOtp] = useState("");
    const submittingRef = useRef(false);
    const isOtpStep = !isRegister && challengeToken.length > 0;
    const [searchParams] = useSearchParams();
    useEffect(() => {
        if (!isRegister && searchParams.get("verified") === "1") {
            setNotice(
                "Xác thực email thành công. Bạn có thể đăng nhập."
            );
        }
    }, [isRegister, searchParams]);

    function updateField(field: keyof typeof values, value: string) {
        setValues((previous) => ({ ...previous, [field]: value }));
        setError("");
        setNotice("");
    }

    function rememberIdentifier(identifier: string) {
        try {
            if (remember) {
                localStorage.setItem(REMEMBER_KEY, identifier);
            } else {
                localStorage.removeItem(REMEMBER_KEY);
            }
        } catch {
        }
    }

    async function finishLogin(accessToken: string | undefined) {
        if (typeof accessToken !== "string" || accessToken.trim().length === 0) {
            throw new Error("Đăng nhập chưa trả về access token.");
        }

        setBackendUser(null);
        setAccessToken(accessToken.trim());
        const authenticated = await ensureBackendSession();
        if (!authenticated) {
            throw new Error("Không thể khôi phục thông tin đăng nhập.");
        }
        rememberIdentifier(values.identifier.trim());
        setChallengeToken("");
        setOtp("");
        setValues((previous) => ({ ...previous, password: "", confirm: "" }));
        navigate("/board", { replace: true });
    }

    function cancelOtp() {
        setChallengeToken("");
        setOtp("");
        setError("");
        setNotice("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (submittingRef.current) {
            return;
        }

        setError("");
        setNotice("");

        const identifier = values.identifier.trim();

        if (isOtpStep) {
            if (!/^\d{6}$/.test(otp.trim())) {
                setError("Vui lòng nhập mã OTP gồm 6 chữ số.");
                return;
            }
        } else {
            if (!identifier || !values.password) {
                setError("Vui lòng nhập đầy đủ thông tin.");
                return;
            }

            if (isRegister) {
                if (values.name.trim().length < 2 || values.name.trim().length > 50) {
                    setError("Tên người dùng cần từ 2 đến 50 ký tự.");
                    return;
                }

                if (!isValidEmail(identifier)) {
                    setError("Vui lòng nhập địa chỉ email hợp lệ để nhận link xác thực.");
                    return;
                }

                if (values.password.length < 6) {
                    setError("Mật khẩu cần ít nhất 6 ký tự.");
                    return;
                }

                if (values.password !== values.confirm) {
                    setError("Mật khẩu xác nhận chưa khớp.");
                    return;
                }
            }
        }

        submittingRef.current = true;
        setLoading(true);

        try {
            if (isOtpStep) {
                const result = await verifyLoginOtp(challengeToken, otp.trim());

                if (result.requiresTwoFactor === true) {
                    throw new Error("Xác thực OTP chưa hoàn tất. Vui lòng thử lại.");
                }

                await finishLogin(result.accessToken);
                return;
            }

            if (isRegister) {
                const result = await registerAccount({
                    username: values.name.trim(),
                    email: identifier,
                    password: values.password,
                });

                let message = result.message;
                if (!message) {
                    message = "Tài khoản đã được tạo. Vui lòng kiểm tra email để xác thực.";
                }
                if (result.emailSent === false) {
                    message = "Tài khoản đã được tạo nhưng chưa gửi được email xác thực. " +
                        "Vui lòng liên hệ hỗ trợ; không cần đăng ký lại cùng email.";
                }

                setNotice(message);
                setValues((previous) => ({ ...previous, password: "", confirm: "" }));
                setSuccess(true);
                return;
            }

            const result = await loginAccount(identifier, values.password);

            if (result.requiresTwoFactor === true) {
                if (typeof result.challengeToken !== "string" ||
                    result.challengeToken.trim().length === 0) {
                    throw new Error("Không nhận được mã phiên xác thực.");
                }

                setChallengeToken(result.challengeToken.trim());
                setOtp("");
                setValues((previous) => ({ ...previous, password: "" }));
                setNotice("Nhập mã OTP từ ứng dụng xác thực.");
                return;
            }

            if (result.requiresTwoFactor === false) {
                await finishLogin(result.accessToken);
                return;
            }

            if (result.accessToken) {
                await finishLogin(result.accessToken);
                return;
            }

            throw new Error("Phản hồi đăng nhập không hợp lệ: thiếu access token hoặc phiên OTP.");
        } catch (error) {
            if (error instanceof Error) {
                setError(error.message);
            } else {
                setError("Không thể kết nối hệ thống.");
            }
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    }

    const facebookSdk = useRef<FacebookSdk | null>(null);
    const [facebookStatus, setFacebookStatus] = useState<"loading" | "ready" | "error">("loading");
    const [facebookReload, setFacebookReload] = useState(0);
    const [facebookWaiting, setFacebookWaiting] = useState(false);
    const facebookPending = useRef(false);
    const facebookLoginAttempt = useRef(0);
    const facebookWatchdog = useRef<number | null>(null);

    useEffect(() => {
        let active = true;
        facebookSdk.current = null;
        loadFacebookSdk().then((sdk) => {
            if (!active) {
                return;
            }
            facebookSdk.current = sdk;
            setFacebookStatus("ready");
        }).catch(() => {
            if (!active) {
                return;
            }
            facebookSdk.current = null;
            setFacebookStatus("error");
        });
        return () => { active = false; };
    }, [facebookReload]);

    useEffect(() => () => {
        if (facebookWatchdog.current !== null) {
            window.clearTimeout(facebookWatchdog.current);
        }
    }, []);

    function retryFacebookSdk() {
        setError("");
        setNotice("");
        setFacebookStatus("loading");
        setFacebookReload((previous) => previous + 1);
    }

    function handleFacebookClick() {
        if (submittingRef.current || facebookPending.current || isOtpStep) {
            return;
        }

        setError("");
        setNotice("");

        if (facebookStatus === "loading") {
            return;
        }

        if (facebookStatus === "error" || !facebookSdk.current) {
            retryFacebookSdk();
            return;
        }

        facebookPending.current = true;
        setFacebookWaiting(true);

        const attempt = ++facebookLoginAttempt.current;
        const clearWatchdog = () => {
            if (facebookWatchdog.current !== null) {
                window.clearTimeout(facebookWatchdog.current);
                facebookWatchdog.current = null;
            }
        };
        const stopWaiting = () => {
            if (facebookLoginAttempt.current !== attempt) {
                return false;
            }
            facebookPending.current = false;
            setFacebookWaiting(false);
            clearWatchdog();
            return true;
        };

        clearWatchdog();
        // FB SDK không báo lỗi khi popup bị trình duyệt chặn,
        // nên đặt watchdog để nút không bị treo ở trạng thái "Đang chờ Facebook...".
        facebookWatchdog.current = window.setTimeout(() => {
            if (facebookLoginAttempt.current !== attempt) {
                return;
            }
            facebookPending.current = false;
            setFacebookWaiting(false);
            facebookWatchdog.current = null;
            setError("Không nhận được phản hồi từ Facebook. Hãy kiểm tra trình chặn popup rồi thử lại.");
        }, 60000);

        try {
            // gọi popup ngay trong thao tác bấm để trình duyệt không chặn
            facebookSdk.current.login((response) => {
                if (!stopWaiting()) {
                    return;
                }
                const accessToken = response.authResponse?.accessToken;
                if (response.status !== "connected" || !accessToken) {
                    setError("Bạn đã hủy hoặc chưa cấp quyền đăng nhập Facebook.");
                    return;
                }
                void completeFacebookLogin(accessToken);
            }, { scope: "public_profile" });
        } catch {
            stopWaiting();
            setError("Không mở được Facebook. Vui lòng cho phép popup và thử lại.");
        }
    }

    async function completeFacebookLogin(accessToken: string) {
        if (submittingRef.current) {
            return;
        }

        submittingRef.current = true;
        setLoading(true);
        setError("");
        setNotice("");

        try {
            const result = await loginWithFacebook(accessToken);
            if (result.requiresTwoFactor) {
                if (!result.challengeToken) {
                    throw new Error("Không nhận được phiên xác thực OTP.");
                }

                setChallengeToken(result.challengeToken);
                setOtp("");
                setValues((previous) => ({ ...previous, password: "", confirm: "" }));
                setNotice("Nhập mã OTP từ ứng dụng xác thực để hoàn tất đăng nhập Facebook.");
                return;
            }

            await finishLogin(result.accessToken);
        } catch (error) {
            if (error instanceof Error) {
                setError(error.message);
            } else {
                setError("Đăng nhập Facebook thất bại.");
            }
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    }

    async function handleGoogleCode(code: string) {
        if (submittingRef.current) {
            return;
        }

        submittingRef.current = true;
        setLoading(true);
        setError("");
        setNotice("");

        try {
            const result = await loginWithGoogleCode(code);
            if (result.requiresTwoFactor) {
                if (!result.challengeToken) {
                    throw new Error("Không nhận được phiên xác thực OTP.");
                }

                setChallengeToken(result.challengeToken);
                setOtp("");
                setValues((previous) => ({ ...previous, password: "", confirm: "" }));
                setNotice("Nhập mã OTP từ ứng dụng xác thực để hoàn tất đăng nhập Google.");
                return;
            }

            await finishLogin(result.accessToken);
        } catch (error) {
            if (error instanceof Error) {
                setError(error.message);
            } else {
                setError("Đăng nhập Google thất bại.");
            }
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    }

    function closePopup() {
        setSuccess(false);
        navigate("/login");
    }

    return (
        <div className="auth-page">
            <PublicNavbar />

            <main className="auth-layout">
                <section className="auth-hero">
                    <div className="auth-art">
                        <AuthIllustration />
                    </div>

                    <h1>
                        Nâng tầm hiệu suất.
                        <br />
                        Kết nối đội ngũ.
                    </h1>

                    <ul className="auth-benefits">
                        {[
                            "Quản lý trực quan",
                            "Cộng tác tức thì",
                            "Tích hợp đa nền tảng",
                        ].map((text) => (
                            <li key={text}>
                                <span>
                                    <Check size={17} aria-hidden="true" />
                                </span>
                                {text}
                            </li>
                        ))}
                    </ul>
                </section>

                <section
                    className={`auth-card ${isRegister ? "auth-register" : "auth-login"
                        }`}
                    aria-label={isRegister ? "Đăng ký tài khoản" : "Đăng nhập tài khoản"}
                >
                    <div className="auth-switch">
                        <Link
                            to="/login"
                            className={!isRegister ? "is-current" : ""}
                            aria-current={!isRegister ? "page" : undefined}
                        >
                            Đăng nhập
                        </Link>

                        <Link
                            to="/register"
                            className={isRegister ? "is-current" : ""}
                            aria-current={isRegister ? "page" : undefined}
                        >
                            Đăng ký
                        </Link>
                    </div>

                    {!isRegister && (
                        <div className="auth-quick-login">
                            <h2>Đăng nhập nhanh</h2>

                            <div className="auth-social-row">
                                <GoogleSignInButton
                                    disabled={loading || isOtpStep || facebookWaiting}
                                    onCode={handleGoogleCode}
                                />

                                <div className="auth-google-signin">
                                <button
                                    type="button"
                                    className="auth-social auth-social-facebook"
                                    disabled={loading || isOtpStep || facebookStatus !== "ready" || facebookWaiting}
                                    aria-busy={facebookStatus === "loading" || facebookWaiting}
                                    aria-label="Đăng nhập bằng Facebook"
                                    onClick={handleFacebookClick}
                                >
                                    <svg className="auth-provider-logo" viewBox="0 0 24 24" aria-hidden="true">
                                        <circle cx="12" cy="12" r="12" fill="#1877f2" />
                                        <path fill="#fff" d="M13.6 22v-8.7h2.9l.4-3.3h-3.3V7.9c0-.9.3-1.6 1.7-1.6H17v-3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.5v3.3h2.8V22h3.3Z" />
                                    </svg>
                                    <span className="auth-provider-label">
                                        <span>Đăng nhập bằng</span>
                                        <span>Facebook</span>
                                    </span>
                                </button>
                                {facebookStatus === "loading" && (
                                    <p className="auth-provider-status" role="status">Đang tải Facebook…</p>
                                )}
                                {facebookStatus === "error" && (
                                    <p className="auth-provider-status auth-provider-status-error" role="status">
                                        Không tải được Facebook.{" "}
                                        <button type="button" className="auth-provider-retry" onClick={retryFacebookSdk}>
                                            Thử lại
                                        </button>
                                    </p>
                                )}
                                {facebookWaiting && <p className="auth-provider-status" role="status">Đang chờ Facebook...</p>}
                                </div>
                            </div>

                            <div className="auth-divider">
                                <span>hoặc bằng tài khoản của bạn</span>
                            </div>
                        </div>
                    )}

                    <form className="auth-form" onSubmit={handleSubmit} noValidate>
                        <fieldset
                            disabled={loading || isOtpStep}
                            style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}
                        >
                            {isRegister && (
                                <Field
                                    label="Tên người dùng"
                                    name="name"
                                    type="text"
                                    autoComplete="nickname"
                                    placeholder="Nhập tên người dùng"
                                    maxLength={50}
                                    value={values.name}
                                    onChange={(event) =>
                                        updateField("name", event.target.value)
                                    }
                                />
                            )}

                            <Field
                                label={isRegister ? "Email" : "Email hoặc tên người dùng"}
                                name="identifier"
                                type="text"
                                autoComplete="username"
                                autoCapitalize="none"
                                spellCheck={false}
                                placeholder={isRegister ? "Nhập email nhận link xác thực" : "Email hoặc tên người dùng"}
                                maxLength={255}
                                value={values.identifier}
                                onChange={(event) =>
                                    updateField("identifier", event.target.value)
                                }
                            />

                            <Field
                                label="Mật khẩu"
                                name="password"
                                type="password"
                                autoComplete={isRegister ? "new-password" : "current-password"}
                                placeholder="Mật khẩu"
                                value={values.password}
                                onChange={(event) =>
                                    updateField("password", event.target.value)
                                }
                            />

                            {isRegister && (
                                <Field
                                    label="Xác nhận mật khẩu"
                                    name="confirm"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="Nhập lại mật khẩu của bạn"
                                    value={values.confirm}
                                    onChange={(event) =>
                                        updateField("confirm", event.target.value)
                                    }
                                />
                            )}

                        </fieldset>

                        {isOtpStep && (
                            <>
                                <Field
                                    label="Mã OTP"
                                    name="otp"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    value={otp}
                                    disabled={loading}
                                    onChange={(event) => {
                                        setOtp(event.target.value.replace(/\D/g, ""));
                                        setError("");
                                    }}
                                />
                                <button
                                    type="button"
                                    className="auth-text-button"
                                    disabled={loading}
                                    onClick={cancelOtp}
                                >
                                    Quay lại đăng nhập
                                </button>
                            </>
                        )}

                        {!isRegister && !isOtpStep && (
                            <div className="auth-options">
                                <label className="auth-remember">
                                    <input
                                        type="checkbox"
                                        checked={remember}
                                        onChange={(event) => setRemember(event.target.checked)}
                                    />
                                    Ghi nhớ tôi
                                </label>

                                <Link
                                    to="/forgot-password"
                                    className="auth-text-button"
                                >
                                    Quên mật khẩu?
                                </Link>
                            </div>
                        )}

                        {error && (
                            <p className="auth-error" role="alert">
                                <AlertTriangle size={24} aria-hidden="true" />
                                <span>{error}</span>
                            </p>
                        )}

                        {notice && (
                            <p className="auth-notice" role="status">
                                {notice}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="auth-primary"
                            disabled={loading}
                        >
                            {loading
                                ? "Đang xử lý…"
                                : isRegister
                                    ? "Tạo tài khoản"
                                    : isOtpStep
                                        ? "Xác thực OTP"
                                        : "Đăng nhập"}
                        </button>
                    </form>
                    {/* {!isRegister && (
                        <div className="auth-resend-verification">
                            <p>Chưa nhận được email xác thực?</p>
                            <label htmlFor="resend-email">Email đã đăng ký</label>
                            <input
                                id="resend-email"
                                type="email"
                                value={resendEmail}
                                onChange={(event) => {
                                    setResendEmail(event.target.value);
                                }}
                                placeholder="Nhập email đã đăng ký"
                                autoComplete="email"
                            />

                            <button
                                type="button"
                                onClick={handleResendVerification}
                                disabled={resending || loading}
                            >
                                {resending ? "Đang gửi yêu cầu..." : "Gửi lại email xác thực"}
                            </button>
                        </div>
                    )}
                    {!isRegister && (
                        <p className="auth-create-account">Chưa có tài khoản?{" "}
                            <Link to="/register">Tạo tài khoản</Link>
                        </p>
                    )} */}
                </section>
            </main>

            {success && (
                <SuccessPopup
                    message={notice}
                    onStart={closePopup}
                    onClose={closePopup}
                />
            )}
        </div>
    );
}
