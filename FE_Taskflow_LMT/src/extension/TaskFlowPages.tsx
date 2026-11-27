import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import PublicNavbar from "../components/PublicNavbar";
import ProjectDropdown from "../components/ProjectDropdown";
import {
    disableTwoFactor,
    setupTwoFactor,
    verifyTwoFactor,
} from "../services/authApi";
import type { TwoFactorSetup } from "../services/authApi";
import {
    Link,
    NavLink,
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    ClipboardList,
    Eye,
    EyeOff,
    FolderPlus,
    Folders,
    LayoutDashboard,
    LogOut,
    Plus,
    Search,
    Settings,
    ShieldCheck,
    Sparkles,
    Target,
    Trash2,
    Users,
    X,
} from "lucide-react";

import {
    addProject,
    addTask,
    applyPasswordReset,
    changePassword,
    deleteAvatar,
    deleteProject,
    deleteTask,
    dismissWelcome,
    logout,
    requestPasswordReset,
    setTwoFactorEnabled,
    updateProfile,
    uploadAvatar,
    updateTask,
    useTaskFlow,
    renameProject,
} from "./store";

import type { Project, WorkTask } from "./store";
import DragBoard from "./DragBoard";
import "../components/Navbar.css";
import "./TaskFlowPages.css";

type Feedback = {
    error: boolean;
    text: string;
} | null;

const statusNames = {
    todo: "Cần làm",
    doing: "Đang làm",
    done: "Hoàn thành",
};

const palette = [
    "#2563eb",
    "#0ea5e9",
    "#22a06b",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
];

const message = (error: unknown) =>
    error instanceof Error
        ? error.message
        : "Không thể thực hiện. Vui lòng thử lại.";

const initials = (name: string) =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(-2)
        .map((word) => word[0])
        .join("")
        .toUpperCase();

const dateLabel = (value: string) =>
    value
        ? value.split("-").reverse().join("/")
        : "Chưa đặt lịch";

function Notice({ value }: { value: Feedback }) {
    return value ? (
        <p
            className={`tf2-notice ${value.error ? "is-error" : ""}`}
            role={value.error ? "alert" : "status"}
        >
            {value.text}
        </p>
    ) : null;
}

function Avatar({
    name,
    src,
}: {
    name: string;
    src: string;
}) {
    return src ? (
        <img
            className="tf2-avatar"
            src={src}
            alt="Ảnh đại diện"
        />
    ) : (
        <span className="tf2-avatar">{initials(name)}</span>
    );
}

function Modal({
    title,
    children,
    onClose,
}: {
    title: string;
    children: ReactNode;
    onClose: () => void;
}) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        const oldOverflow = document.body.style.overflow;

        dialog?.showModal();
        document.body.style.overflow = "hidden";

        return () => {
            dialog?.close();
            document.body.style.overflow = oldOverflow;
        };
    }, []);

    return (
        <dialog
            ref={ref}
            className="tf2-modal"
            aria-label={title}
            onCancel={onClose}
        >
            <div className="tf2-modal-head">
                <h2>{title}</h2>
                <button
                    type="button"
                    className="tf2-icon"
                    aria-label="Đóng cửa sổ"
                    onClick={onClose}
                >
                    <X size={20} />
                </button>
            </div>
            {children}
        </dialog>
    );
}

function PasswordField({
    label,
    value,
    onChange,
    current = false,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    current?: boolean;
}) {
    const [show, setShow] = useState(false);

    return (
        <label className="tf2-field">
            {label}
            <span className="tf2-password">
                <input
                    aria-label={label}
                    type={show ? "text" : "password"}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    autoComplete={
                        current ? "current-password" : "new-password"
                    }
                    required
                />
                <button
                    type="button"
                    className="tf2-icon"
                    aria-label={`${show ? "Ẩn" : "Hiện"} ${label.toLowerCase()}`}
                    onClick={() => setShow(!show)}
                >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </span>
        </label>
    );
}

function PublicFrame({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <div className="tf2-public">
            <header className="tf2-public-header">
                <Link to="/" className="tf2-brand">
                    <span><Check size={20} /></span>
                    Task<b>Flow</b>
                </Link>
            </header>
            <main className="tf2-public-main">{children}</main>
        </div>
    );
}

/* ================= VỀ CHÚNG TÔI ================= */

export function AboutPage() {
    const values = [
        {
            icon: Target,
            title: "Sứ mệnh",
            text: "Giúp đội nhóm tổ chức công việc rõ ràng, giảm thời gian quản lý và tập trung vào mục tiêu chung.",
        },
        {
            icon: Eye,
            title: "Tầm nhìn",
            text: "Một không gian làm việc dễ tiếp cận, nơi mọi thành viên biết việc cần làm và tiến độ của cả nhóm.",
        },
        {
            icon: ShieldCheck,
            title: "Giá trị cốt lõi",
            text: "Đơn giản để bắt đầu. Minh bạch khi cộng tác. Linh hoạt với cách làm việc của mỗi đội nhóm.",
        },
    ];

    return (
        <div className="tf2-about">
            <PublicNavbar />

            <main className="tf2-about-main">
                <section className="tf2-about-hero">
                    <div>
                        <p className="tf2-eyebrow">
                            <Sparkles size={16} /> VỀ CHÚNG TÔI
                        </p>
                        <h1>
                            Để mỗi đội nhóm
                            <br />
                            làm việc <em>hiệu quả hơn.</em>
                        </h1>
                        <p>
                            TaskFlow kết nối con người, sắp xếp công việc và
                            giúp bạn nhìn rõ tiến độ trong một không gian
                            đơn giản, trực quan.
                        </p>
                        <a href="#tf2-story" className="tf2-btn primary">
                            Câu chuyện của chúng tôi <ArrowRight size={17} />
                        </a>
                    </div>

                    <div className="tf2-about-art">
                        <div className="tf2-art-head">
                            <span>✓ TaskFlow</span>
                            <span>Không gian cộng tác</span>
                        </div>

                        <div className="tf2-mini-board">
                            {["Ý tưởng", "Đang làm", "Hoàn thành"].map(
                                (label, index) => (
                                    <div key={label}>
                                        <strong>{label}</strong>
                                        {[0, 1, 2].map((number) => (
                                            <span
                                                key={number}
                                                style={{
                                                    borderLeftColor:
                                                        palette[(index + number) % palette.length],
                                                }}
                                            >
                                                <i />
                                                <i />
                                                <small>● ●</small>
                                            </span>
                                        ))}
                                    </div>
                                ),
                            )}
                        </div>

                        <div className="tf2-art-note">
                            <Users size={18} />
                            Cùng rõ mục tiêu. Cùng tạo kết quả.
                        </div>
                    </div>
                </section>

                <section className="tf2-values">
                    {values.map(({ icon: Icon, title, text }) => (
                        <article className="tf2-card" key={title}>
                            <span className="tf2-feature-icon">
                                <Icon size={24} />
                            </span>
                            <h2>{title}</h2>
                            <p>{text}</p>
                        </article>
                    ))}
                </section>

                <section id="tf2-story" className="tf2-card tf2-story">
                    <p className="tf2-eyebrow">
                        BẮT ĐẦU TỪ MỘT ĐIỀU GIẢN DỊ
                    </p>
                    <h2>
                        Bớt lo quản lý. Thêm thời gian để cùng tạo nên điều tốt.
                    </h2>
                    <p>
                        Khi công việc nằm rải rác trong tin nhắn, ghi chú và
                        cuộc họp, mọi người dễ mất đi bức tranh chung.
                        TaskFlow đưa những công việc ấy về cùng một nơi:
                        ai đang làm gì, điều gì cần ưu tiên và mục tiêu
                        tiếp theo là gì.
                    </p>
                </section>

                <section className="tf2-card tf2-team">
                    <h2>Những vai trò tạo nên TaskFlow</h2>
                    <p>
                        Thiết kế, phát triển và lắng nghe để sản phẩm
                        mỗi ngày một tốt hơn.
                    </p>
                    <div className="tf2-values">
                        {[
                            "Thiết kế trải nghiệm",
                            "Phát triển sản phẩm",
                            "Lắng nghe người dùng",
                        ].map((role, index) => (
                            <article key={role}>
                                <span
                                    className="tf2-team-avatar"
                                    style={{ color: palette[index] }}
                                >
                                    <Users size={32} />
                                </span>
                                <h3>{role}</h3>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="tf2-about-cta">
                    <div>
                        <h2>Dự án đầu tiên của bạn bắt đầu từ đây.</h2>
                        <p>Tạo không gian riêng và cùng làm việc tốt hơn.</p>
                    </div>
                    <Link className="tf2-btn primary" to="/start">
                        Bắt đầu với TaskFlow <ArrowRight size={17} />
                    </Link>
                </section>
            </main>
        </div>
    );
}

/* ================= QUÊN / ĐẶT LẠI MẬT KHẨU ================= */

export function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<Feedback>(null);
    const [url, setUrl] = useState<string | null>(null);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setFeedback(null);
        setUrl(null);

        try {
            const result = await requestPasswordReset(email);
            setUrl(result.demoResetUrl);
            setFeedback({
                error: false,
                text: "Yêu cầu đã được ghi nhận. Với tài khoản hợp lệ, bạn có thể tiếp tục đặt lại mật khẩu.",
            });
        } catch (error) {
            setFeedback({ error: true, text: message(error) });
        } finally {
            setBusy(false);
        }
    }

    return (
        <PublicFrame>
            <section className="tf2-card tf2-auth-utility">
                <Link className="tf2-back" to="/login">
                    <ArrowLeft size={16} /> Quay lại đăng nhập
                </Link>

                <span className="tf2-utility-icon">
                    <ShieldCheck size={32} />
                </span>

                <h1>Quên mật khẩu</h1>
                <p>
                    Nhập email đã đăng ký để tạo yêu cầu đặt lại mật khẩu.
                </p>

                <form onSubmit={submit}>
                    <label className="tf2-field">
                        Email đăng ký
                        <input
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="ban@example.com"
                            required
                        />
                    </label>

                    <Notice value={feedback} />

                    <button className="tf2-btn primary" disabled={busy}>
                        {busy ? "Đang xử lý…" : "Gửi yêu cầu đặt lại mật khẩu"}
                    </button>
                </form>

                <div className="tf2-demo-note">
                    Bản demo chưa gửi email hoặc xác minh chủ sở hữu.
                    Liên kết dùng thử có hiệu lực 24 giờ, dùng một lần
                    trong tab này.

                    {url && (
                        <Link to={url}>
                            Mở trang đặt lại mật khẩu dùng thử
                            <ArrowRight size={15} />
                        </Link>
                    )}
                </div>
            </section>
        </PublicFrame>
    );
}

export function ResetPasswordPage() {
    const [params] = useSearchParams();
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [feedback, setFeedback] = useState<Feedback>(null);
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setFeedback(null);

        if (password !== confirm) {
            setFeedback({
                error: true,
                text: "Mật khẩu xác nhận chưa khớp.",
            });
            return;
        }

        setBusy(true);

        try {
            await applyPasswordReset(
                params.get("token") ?? "",
                password,
            );
            setDone(true);
        } catch (error) {
            setFeedback({ error: true, text: message(error) });
        } finally {
            setBusy(false);
        }
    }

    return (
        <PublicFrame>
            <section className="tf2-card tf2-auth-utility">
                <Link className="tf2-back" to="/login">
                    <ArrowLeft size={16} /> Quay lại đăng nhập
                </Link>

                <span className="tf2-utility-icon">
                    <CheckCircle2 size={32} />
                </span>

                <h1>
                    {done ? "Đã cập nhật mật khẩu" : "Tạo mật khẩu mới"}
                </h1>

                {done ? (
                    <>
                        <p>
                            Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.
                        </p>
                        <Link className="tf2-btn primary" to="/login">
                            Đăng nhập
                        </Link>
                    </>
                ) : !params.get("token") ? (
                    <>
                        <Notice
                            value={{
                                error: true,
                                text: "Liên kết không hợp lệ hoặc thiếu mã đặt lại.",
                            }}
                        />
                        <Link to="/forgot-password">Tạo yêu cầu mới</Link>
                    </>
                ) : (
                    <>
                        <p>Sử dụng mật khẩu từ 8 ký tự.</p>

                        <form onSubmit={submit}>
                            <PasswordField
                                label="Mật khẩu mới"
                                value={password}
                                onChange={setPassword}
                            />
                            <PasswordField
                                label="Xác nhận mật khẩu mới"
                                value={confirm}
                                onChange={setConfirm}
                            />

                            <Notice value={feedback} />

                            <button className="tf2-btn primary" disabled={busy}>
                                {busy ? "Đang lưu…" : "Lưu mật khẩu mới"}
                            </button>
                        </form>

                        <Link className="tf2-back" to="/forgot-password">
                            Tạo lại yêu cầu đặt lại mật khẩu
                        </Link>
                    </>
                )}
            </section>
        </PublicFrame>
    );
}

/* ================= ĐĂNG XUẤT ================= */

export function LogoutSuccessPage() {
    const navigate = useNavigate();
    const [seconds, setSeconds] = useState(3);
    const [logoutError, setLogoutError] = useState("");
    const [loggedOut, setLoggedOut] = useState(false);

    useEffect(() => {
        let active = true;

        async function completeLogout() {
            try {
                await logout();
                if (active) {
                    setLoggedOut(true);
                }
            } catch (error) {
                if (active) {
                    setLogoutError(message(error));
                }
            }
        }

        completeLogout();
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!loggedOut) {
            return;
        }

        const timer = window.setInterval(() => {
            setSeconds((value) => Math.max(0, value - 1));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [loggedOut]);

    useEffect(() => {
        if (loggedOut && seconds === 0) {
            navigate("/login", { replace: true });
        }
    }, [loggedOut, seconds, navigate]);

    if (logoutError) {
        return <PublicFrame><p role="alert">{logoutError}</p></PublicFrame>;
    }

    if (!loggedOut) {
        return <PublicFrame><p>Đang đăng xuất...</p></PublicFrame>;
    }

    return (
        <PublicFrame>
            <section className="tf2-card tf2-auth-utility tf2-logout">
                <span className="tf2-utility-icon">
                    <LogOut size={35} />
                </span>

                <p className="tf2-eyebrow">HẸN GẶP LẠI BẠN</p>
                <h1>Đăng xuất thành công!</h1>

                <p>
                    Cảm ơn bạn đã đồng hành cùng TaskFlow.
                    Công việc của bạn đã được lưu trên trình duyệt này.
                </p>

                <p className="tf2-muted">
                    Tự động về trang đăng nhập sau{" "}
                    <strong>{seconds} giây</strong>.
                </p>

                <Link
                    className="tf2-btn primary"
                    to="/login"
                    replace
                >
                    Đăng nhập lại
                </Link>

                <Link className="tf2-back" to="/">
                    Quay lại Trang chủ
                </Link>
            </section>
        </PublicFrame>
    );
}

/* ================= HỒ SƠ ================= */

export function ProfilePage() {
    const { user } = useTaskFlow();

    const [draft, setDraft] = useState(() => ({
        name: user?.name ?? "",
        username: user?.username ?? "",
        phone: user?.phone ?? "",
    }));
    const [busyAvatar, setBusyAvatar] = useState(false);

    const [passwords, setPasswords] = useState({
        current: "",
        next: "",
        confirm: "",
    });

    const [profileFeedback, setProfileFeedback] =
        useState<Feedback>(null);

    const [passwordFeedback, setPasswordFeedback] =
        useState<Feedback>(null);

    const [busyProfile, setBusyProfile] = useState(false);
    const [busyPassword, setBusyPassword] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    function update(
        field: keyof typeof draft,
        value: string,
    ) {
        setDraft((old) => ({ ...old, [field]: value }));
        setProfileFeedback(null);
    }

    async function saveProfile(event: FormEvent) {
        event.preventDefault();
        setBusyProfile(true);
        setProfileFeedback(null);

        try {
            await updateProfile({
                name: draft.name,
                username: draft.username,
                phone: draft.phone,
            });

            setProfileFeedback({
                error: false,
                text: "Đã lưu thông tin cá nhân của bạn.",
            });
        } catch (error) {
            setProfileFeedback({
                error: true,
                text: message(error),
            });
        } finally {
            setBusyProfile(false);
        }
    }

    async function chooseAvatar(file: File | undefined) {
        if (!file) return;

        if (
            !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
            file.size > 1024 * 1024
        ) {
            setProfileFeedback({
                error: true,
                text: "Chọn ảnh JPG, PNG hoặc WebP không quá 1 MB.",
            });
            return;
        }

        setBusyAvatar(true);
        setProfileFeedback(null);

        try {
            await uploadAvatar(file);
            setProfileFeedback({
                error: false,
                text: "Đã cập nhật ảnh đại diện.",
            });
        } catch (error) {
            setProfileFeedback({
                error: true,
                text: message(error),
            });
        } finally {
            setBusyAvatar(false);
        }
    }

    async function savePassword(event: FormEvent) {
        event.preventDefault();
        setPasswordFeedback(null);

        if (passwords.next !== passwords.confirm) {
            setPasswordFeedback({
                error: true,
                text: "Mật khẩu xác nhận chưa khớp.",
            });
            return;
        }

        setBusyPassword(true);

        try {
            await changePassword(passwords.current, passwords.next);

            setPasswords({
                current: "",
                next: "",
                confirm: "",
            });

            setPasswordFeedback({
                error: false,
                text: "Đã cập nhật mật khẩu.",
            });
        } catch (error) {
            setPasswordFeedback({
                error: true,
                text: message(error),
            });
        } finally {
            setBusyPassword(false);
        }
    }

    return (
        <div className="tf2-profile">
            <div className="tf2-heading">
                <div>
                    <p className="tf2-eyebrow">TÀI KHOẢN CỦA BẠN</p>
                    <h1>Hồ sơ cá nhân</h1>
                    <p>Cập nhật thông tin và quản lý bảo mật tài khoản.</p>
                </div>
            </div>

            <form className="tf2-card" onSubmit={saveProfile}>
                <h2>Thông tin cá nhân</h2>

                <fieldset
                    disabled={busyProfile}
                    className="tf2-profile-grid"
                >
                    <div className="tf2-avatar-editor">
                        <Avatar name={draft.name} src={user?.avatar ?? ""} />

                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            hidden
                            onChange={(event) => {
                                chooseAvatar(event.target.files?.[0]);
                                event.target.value = "";
                            }}
                        />

                        <button
                            className="tf2-btn light"
                            type="button"
                            disabled={busyAvatar}
                            onClick={() => fileRef.current?.click()}
                        >
                            {busyAvatar ? "Đang tải..." : "Đổi ảnh"}
                        </button>

                        {user?.avatar && (
                            <button
                                className="tf2-text-button"
                                type="button"
                                disabled={busyAvatar}
                                onClick={async () => {
                                    setBusyAvatar(true);
                                    try {
                                        await deleteAvatar();
                                        setProfileFeedback({ error: false, text: "Đã xóa ảnh đại diện." });
                                    } catch (error) {
                                        setProfileFeedback({ error: true, text: message(error) });
                                    } finally {
                                        setBusyAvatar(false);
                                    }
                                }}
                            >
                                Gỡ ảnh
                            </button>
                        )}

                        <small>JPG, PNG, WebP · tối đa 1 MB</small>
                    </div>

                    <div className="tf2-grid2">
                        <label className="tf2-field">
                            Họ và tên
                            <input
                                required
                                maxLength={80}
                                value={draft.name}
                                onChange={(event) =>
                                    update("name", event.target.value)
                                }
                            />
                        </label>

                        <label className="tf2-field">
                            Username
                            <input
                                required
                                value={draft.username}
                                onChange={(event) =>
                                    update("username", event.target.value)
                                }
                            />
                        </label>

                        <label className="tf2-field">
                            Số điện thoại
                            <input
                                type="tel"
                                value={draft.phone}
                                onChange={(event) =>
                                    update("phone", event.target.value)
                                }
                            />
                        </label>

                        <label className="tf2-field">
                            Email
                            <input
                                readOnly
                                value={user?.email ?? ""}
                                placeholder="Tài khoản đăng ký bằng SĐT"
                            />
                        </label>
                    </div>
                </fieldset>

                <Notice value={profileFeedback} />

                <div className="tf2-actions">
                    <button
                        className="tf2-btn primary"
                        disabled={busyProfile}
                    >
                        {busyProfile ? "Đang lưu…" : "Lưu thay đổi"}
                    </button>
                </div>
            </form>

            <form className="tf2-card" onSubmit={savePassword}>
                <h2>Bảo mật & mật khẩu</h2>

                <fieldset
                    disabled={busyPassword}
                    className="tf2-grid3"
                >
                    <PasswordField
                        current
                        label="Mật khẩu hiện tại"
                        value={passwords.current}
                        onChange={(value) =>
                            setPasswords({ ...passwords, current: value })
                        }
                    />
                    <PasswordField
                        label="Mật khẩu mới"
                        value={passwords.next}
                        onChange={(value) =>
                            setPasswords({ ...passwords, next: value })
                        }
                    />
                    <PasswordField
                        label="Xác nhận mật khẩu mới"
                        value={passwords.confirm}
                        onChange={(value) =>
                            setPasswords({ ...passwords, confirm: value })
                        }
                    />
                </fieldset>

                <Notice value={passwordFeedback} />

                <div className="tf2-actions">
                    <button
                        className="tf2-btn primary"
                        disabled={busyPassword}
                    >
                        {busyPassword ? "Đang cập nhật…" : "Cập nhật mật khẩu"}
                    </button>
                </div>

            </form>
            {user?.id.startsWith("backend:") && (
                <TwoFactorSettings key={user.id} userId={user.id} enabled={user.twoFactorEnabled === 1} />
            )}
        </div>
    );
}

function TwoFactorSettings({ userId, enabled }: { userId: string; enabled: boolean }) {
    const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
    const [disabling, setDisabling] = useState(false);
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<Feedback>(null);

    function closeForm() {
        setSetup(null);
        setDisabling(false);
        setPassword("");
        setCode("");
    }

    async function openForm() {
        setFeedback(null);
        if (enabled) {
            setDisabling(true);
            return;
        }

        setBusy(true);
        try {
            setSetup(await setupTwoFactor());
        } catch (error) {
            setFeedback({ error: true, text: message(error) });
        } finally {
            setBusy(false);
        }
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        setFeedback(null);
        setBusy(true);
        try {
            const result = disabling
                ? await disableTwoFactor(password, code)
                : await verifyTwoFactor(code);
            setTwoFactorEnabled(userId, !disabling);
            closeForm();
            setFeedback({ error: false, text: result.message });
        } catch (error) {
            setFeedback({ error: true, text: message(error) });
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="tf2-card">
            <div className="tf2-security">
                <ShieldCheck size={22} aria-hidden="true" />
                <div>
                    <h2>Xác thực hai yếu tố (2FA)</h2>
                    <p>{enabled
                        ? "2FA đang bật. Khi đăng nhập, bạn cần nhập mã từ ứng dụng xác thực."
                        : "2FA đang tắt. Bạn có thể bật bằng Google Authenticator hoặc Microsoft Authenticator."}</p>
                </div>
                {!setup && !disabling && (
                    <button type="button" className="tf2-btn light" disabled={busy} onClick={openForm}>
                        {busy ? "Đang tải…" : enabled ? "Tắt 2FA" : "Bật 2FA"}
                    </button>
                )}
            </div>

            {(setup || disabling) && (
                <form className="tf2-two-factor-form" onSubmit={submit}>
                    {setup && (
                        <div>
                            <p>Quét mã QR hoặc nhập khóa bên dưới vào ứng dụng xác thực, sau đó nhập mã 6 chữ số.</p>
                            <img src={`data:image/png;base64,${setup.qrCodeBase64}`} width={160} height={160}
                                alt="Mã QR để thiết lập ứng dụng xác thực" />
                            <label className="tf2-field">
                                Khóa thiết lập thủ công
                                <input value={setup.manualEntryKey} readOnly spellCheck={false} />
                            </label>
                        </div>
                    )}
                    <fieldset disabled={busy} className="tf2-grid2">
                        {disabling && (
                            <PasswordField current label="Mật khẩu hiện tại" value={password} onChange={setPassword} />
                        )}
                        <label className="tf2-field">
                            Mã xác thực
                            <input
                                required
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                value={code}
                                onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ""))}
                            />
                        </label>
                    </fieldset>
                    <div className="tf2-actions">
                        <button type="button" className="tf2-btn light" disabled={busy} onClick={() => {
                            closeForm();
                            setFeedback(null);
                        }}>Hủy</button>
                        <button type="submit" className="tf2-btn primary" disabled={busy || code.length !== 6}>
                            {busy ? "Đang xác nhận…" : disabling ? "Xác nhận tắt 2FA" : "Xác nhận bật 2FA"}
                        </button>
                    </div>
                </form>
            )}
            <Notice value={feedback} />
        </section>
    );
}

/* ================= TẠO DỰ ÁN ================= */

function ProjectDialog({
    onClose,
}: {
    onClose: () => void;
}) {
    const [draft, setDraft] = useState({
        name: "",
        description: "",
        color: palette[0],
        startDate: "",
        endDate: "",
    });

    const [members, setMembers] = useState<string[]>([]);
    const [member, setMember] = useState("");
    const [feedback, setFeedback] = useState<Feedback>(null);

    function addMember() {
        const email = member.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setFeedback({
                error: true,
                text: "Email thành viên chưa hợp lệ.",
            });
            return;
        }

        setMembers((old) => [...new Set([...old, email])]);
        setMember("");
        setFeedback(null);
    }

    function submit(event: FormEvent) {
        event.preventDefault();

        try {
            addProject({
                ...draft,
                members: [
                    ...members,
                    ...(member.trim() ? [member.trim()] : []),
                ],
            });

            onClose();
        } catch (error) {
            setFeedback({ error: true, text: message(error) });
        }
    }

    return (
        <Modal title="Tạo dự án mới" onClose={onClose}>
            <form onSubmit={submit}>
                <label className="tf2-field">
                    Tên dự án *
                    <input
                        autoFocus
                        required
                        maxLength={100}
                        placeholder="Ví dụ: Phát triển TaskFlow Web App"
                        value={draft.name}
                        onChange={(event) =>
                            setDraft({ ...draft, name: event.target.value })
                        }
                    />
                </label>

                <label className="tf2-field">
                    Mô tả
                    <textarea
                        rows={3}
                        maxLength={1000}
                        value={draft.description}
                        onChange={(event) =>
                            setDraft({
                                ...draft,
                                description: event.target.value,
                            })
                        }
                    />
                </label>

                <fieldset className="tf2-color-field">
                    <legend>Màu nhận diện</legend>
                    <div className="tf2-colors">
                        {palette.map((color) => (
                            <button
                                key={color}
                                type="button"
                                style={{ background: color }}
                                aria-label={`Chọn màu ${color}`}
                                aria-pressed={draft.color === color}
                                onClick={() => setDraft({ ...draft, color })}
                            >
                                {draft.color === color && <Check size={17} />}
                            </button>
                        ))}
                    </div>
                </fieldset>

                <div className="tf2-grid2">
                    <label className="tf2-field">
                        Ngày bắt đầu
                        <input
                            type="date"
                            value={draft.startDate}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    startDate: event.target.value,
                                })
                            }
                        />
                    </label>

                    <label className="tf2-field">
                        Ngày kết thúc
                        <input
                            type="date"
                            min={draft.startDate || undefined}
                            value={draft.endDate}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    endDate: event.target.value,
                                })
                            }
                        />
                    </label>
                </div>

                <label className="tf2-field">
                    Thành viên
                    <span className="tf2-member-add">
                        <input
                            aria-label="Thành viên"
                            value={member}
                            placeholder="Nhập email thành viên"
                            onChange={(event) =>
                                setMember(event.target.value)
                            }
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    addMember();
                                }
                            }}
                        />
                        <button
                            className="tf2-btn light"
                            type="button"
                            onClick={addMember}
                        >
                            Thêm
                        </button>
                    </span>
                </label>

                <div className="tf2-chips">
                    {members.map((email) => (
                        <span key={email}>
                            {email}
                            <button
                                type="button"
                                aria-label={`Gỡ ${email}`}
                                onClick={() =>
                                    setMembers(
                                        members.filter((value) => value !== email),
                                    )
                                }
                            >
                                <X size={13} />
                            </button>
                        </span>
                    ))}
                </div>

                <small className="tf2-muted">
                    Danh sách email được lưu trong dự án;
                    bản demo chưa gửi lời mời.
                </small>

                <Notice value={feedback} />

                <div className="tf2-actions">
                    <button
                        className="tf2-btn light"
                        type="button"
                        onClick={onClose}
                    >
                        Hủy
                    </button>
                    <button className="tf2-btn primary">
                        Tạo dự án
                    </button>
                </div>
            </form>
        </Modal>
    );
}

/* ================= THÊM / SỬA CÔNG VIỆC ================= */

function TaskDialog({
    projects,
    initial,
    selectedProject,
    onClose,
}: {
    projects: Project[];
    initial: WorkTask | null;
    selectedProject: string;
    onClose: () => void;
}) {
    const [draft, setDraft] =
        useState<Omit<WorkTask, "id">>(() =>
            initial
                ? { ...initial }
                : {
                    title: "",
                    description: "",
                    projectId: projects.some(
                        (item) => item.id === selectedProject,
                    )
                        ? selectedProject
                        : projects[0]?.id ?? "",
                    status: "todo",
                    priority: "medium",
                    dueDate: "",
                },
        );

    const [feedback, setFeedback] = useState<Feedback>(null);

    function submit(event: FormEvent) {
        event.preventDefault();

        try {
            if (initial) {
                updateTask(initial.id, draft);
            } else {
                addTask(draft);
            }

            onClose();
        } catch (error) {
            setFeedback({ error: true, text: message(error) });
        }
    }

    return (
        <Modal
            title={initial ? "Chỉnh sửa công việc" : "Thêm công việc"}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <label className="tf2-field">
                    Tên công việc *
                    <input
                        autoFocus
                        required
                        maxLength={160}
                        placeholder="Bạn cần hoàn thành điều gì?"
                        value={draft.title}
                        onChange={(event) =>
                            setDraft({ ...draft, title: event.target.value })
                        }
                    />
                </label>

                <label className="tf2-field">
                    Dự án
                    <select
                        aria-label="Dự án"
                        value={draft.projectId}
                        onChange={(event) =>
                            setDraft({
                                ...draft,
                                projectId: event.target.value,
                            })
                        }
                    >
                        {projects.map((project) => (
                            <option key={project.id} value={project.id}>
                                {project.name}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="tf2-field">
                    Mô tả
                    <textarea
                        rows={3}
                        value={draft.description}
                        onChange={(event) =>
                            setDraft({
                                ...draft,
                                description: event.target.value,
                            })
                        }
                    />
                </label>

                <div className="tf2-grid2">
                    <label className="tf2-field">
                        Trạng thái
                        <select
                            aria-label="Trạng thái"
                            value={draft.status}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    status: event.target.value as WorkTask["status"],
                                })
                            }
                        >
                            {Object.entries(statusNames).map(
                                ([value, text]) => (
                                    <option key={value} value={value}>
                                        {text}
                                    </option>
                                ),
                            )}
                        </select>
                    </label>

                    <label className="tf2-field">
                        Độ ưu tiên
                        <select
                            aria-label="Độ ưu tiên"
                            value={draft.priority}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    priority: event.target.value as WorkTask["priority"],
                                })
                            }
                        >
                            <option value="low">Thấp</option>
                            <option value="medium">Trung bình</option>
                            <option value="high">Cao</option>
                        </select>
                    </label>
                </div>

                <label className="tf2-field">
                    Hạn hoàn thành
                    <input
                        type="date"
                        value={draft.dueDate}
                        onChange={(event) =>
                            setDraft({
                                ...draft,
                                dueDate: event.target.value,
                            })
                        }
                    />
                </label>

                <Notice value={feedback} />

                <div className="tf2-actions">
                    <button
                        className="tf2-btn light"
                        type="button"
                        onClick={onClose}
                    >
                        Hủy
                    </button>
                    <button className="tf2-btn primary">
                        {initial ? "Lưu thay đổi" : "Thêm công việc"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

/* ================= KHÔNG GIAN LÀM VIỆC ================= */

export function Workspace({
    view,
}: {
    view: "board" | "projects" | "tasks" | "settings";
}) {
    const { user, projects, tasks, welcomeDismissed } = useTaskFlow();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();

    const rawProject = params.get("project") ?? "all";

    const selectedProject = projects.some(
        (project) => project.id === rawProject,
    )
        ? rawProject
        : "all";

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [projectOpen, setProjectOpen] = useState(false);
    const [taskOpen, setTaskOpen] = useState(false);

    const [editingTask, setEditingTask] =
        useState<WorkTask | null>(null);

    const [deleting, setDeleting] = useState<{
        type: "project" | "task";
        id: string;
        title: string;
    } | null>(null);

    const [feedback, setFeedback] = useState<Feedback>(null);

    const userId = user?.id;

    useEffect(() => {
        if (!userId) return;

        const incorrectNames = projects.filter((project) => {
            const normalized = project.name
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/\s+/g, "")
                .toLowerCase();

            return (
                normalized === "taskflowphattrien" &&
                project.name !== "TaskFlow phát triển"
            );
        });

        try {
            incorrectNames.forEach((project) => {
                renameProject(project.id, "TaskFlow phát triển");
            });
        } catch (error) {
            // Báo lỗi khi đồng bộ dữ liệu với bộ lưu trữ ngoài React.
            // oxlint-disable-next-line react/set-state-in-effect
            setFeedback({
                error: true,
                text: message(error),
            });
        }
    }, [projects, userId]);

    if (!user) return null;

    const progress = (id?: string) => {
        const list = tasks.filter(
            (task) => !id || task.projectId === id,
        );

        return list.length
            ? Math.round(
                (list.filter((task) => task.status === "done").length /
                    list.length) *
                100,
            )
            : 0;
    };

    const matches = (value: string) =>
        value
            .toLocaleLowerCase("vi")
            .includes(search.trim().toLocaleLowerCase("vi"));

    const visibleTasks = tasks.filter(
        (task) =>
            (selectedProject === "all" ||
                task.projectId === selectedProject) &&
            matches(`${task.title} ${task.description}`),
    );

    const visibleProjects = projects.filter(
        (project) =>
            (selectedProject === "all" ||
                project.id === selectedProject) &&
            matches(`${project.name} ${project.description}`) &&
            (filter === "all" ||
                (filter === "done"
                    ? progress(project.id) === 100
                    : progress(project.id) < 100)),
    );

    function act(action: () => void) {
        try {
            action();
            setFeedback(null);
        } catch (error) {
            setFeedback({ error: true, text: message(error) });
        }
    }

    function openTask(task: WorkTask | null = null) {
        if (!projects.length) {
            setProjectOpen(true);
            return;
        }

        setEditingTask(task);
        setTaskOpen(true);
    }

    function taskCard(task: WorkTask) {
        return (
            <article className="tf2-task" key={task.id}>
                <div className="tf2-task-top">
                    <span className={`tf2-priority ${task.priority}`}>
                        {
                            {
                                low: "Thấp",
                                medium: "Trung bình",
                                high: "Cao",
                            }[task.priority]
                        }
                    </span>
                    <button
                        type="button"
                        className="tf2-icon"
                        aria-label={`Xóa ${task.title}`}
                        onClick={() =>
                            setDeleting({
                                type: "task",
                                id: task.id,
                                title: task.title,
                            })
                        }
                    >
                        <Trash2 size={15} />
                    </button>
                </div>

                <button
                    className="tf2-task-title"
                    type="button"
                    onClick={() => openTask(task)}
                >
                    {task.title}
                </button>

                {task.description && <p>{task.description}</p>}

                <small>
                    {projects.find(
                        (item) => item.id === task.projectId,
                    )?.name}
                </small>

                {task.dueDate && (
                    <small>{dateLabel(task.dueDate)}</small>
                )}

                <select
                    aria-label={`Trạng thái của ${task.title}`}
                    value={task.status}
                    onChange={(event) =>
                        act(() =>
                            updateTask(task.id, {
                                status: event.target.value as WorkTask["status"],
                            }),
                        )
                    }
                >
                    {Object.entries(statusNames).map(([value, text]) => (
                        <option key={value} value={value}>
                            {text}
                        </option>
                    ))}
                </select>
            </article>
        );
    }

    return (
        <div className="tf2-shell">
            <aside className="tf2-sidebar">
                <Link to="/" className="tf2-brand">
                    <span><Check size={20} /></span>
                    Task<b>Flow</b>
                </Link>

                <small className="tf2-nav-caption">
                    KHÔNG GIAN CỦA BẠN
                </small>

                <nav className="tf2-nav" aria-label="Không gian làm việc">
                    <NavLink to="/board">
                        <LayoutDashboard size={18} /> Tổng quan
                    </NavLink>
                    <NavLink to="/projects">
                        <Folders size={18} /> Dự án
                    </NavLink>
                    <NavLink to="/tasks">
                        <ClipboardList size={18} /> Công việc
                    </NavLink>
                    <NavLink to="/settings">
                        <Settings size={18} /> Cài đặt
                    </NavLink>
                </nav>

                <div className="tf2-project-list">
                    <div>
                        <span>Dự án gần đây</span>
                        <button
                            className="tf2-icon"
                            type="button"
                            aria-label="Tạo dự án mới"
                            onClick={() => setProjectOpen(true)}
                        >
                            <Plus size={17} />
                        </button>
                    </div>

                    {projects.length ? (
                        projects
                            .slice(-5)
                            .reverse()
                            .map((project) => (
                                <Link
                                    key={project.id}
                                    to={`/board?project=${project.id}`}
                                >
                                    <i style={{ background: project.color }} />
                                    {project.name}
                                </Link>
                            ))
                    ) : (
                        <p>
                            Bạn chưa có dự án nào.
                            <br />
                            Bấm + để bắt đầu.
                        </p>
                    )}
                </div>

                <div className="tf2-sidebar-bottom">
                    <div className="tf2-summary">
                        <span>
                            Tiến độ tổng thể <strong>{progress()}%</strong>
                        </span>
                        <progress max={100} value={progress()} />
                        <small>
                            {tasks.filter((task) => task.status === "done").length}
                            /{tasks.length} công việc hoàn thành
                        </small>
                    </div>

                    <Link className="tf2-user" to="/settings">
                        <Avatar name={user.name} src={user.avatar} />
                        <span>
                            <strong>{user.name}</strong>
                            <small>@{user.username}</small>
                        </span>
                    </Link>

                    <button
                        className="tf2-logout-button"
                        type="button"
                        onClick={() =>
                            navigate("/logout-success", { replace: true })
                        }
                    >
                        <LogOut size={16} /> Đăng xuất
                    </button>
                </div>
            </aside>

            <div className="tf2-main">
                <header className="tf2-topbar">
                    {view === "settings" ? (
                        <strong>Hồ sơ cá nhân</strong>
                    ) : (
                            <ProjectDropdown
                                value={selectedProject}
                                projects={projects}
                                onChange={(id) =>
                                    setParams(
                                        id === "all"
                                            ? {}
                                            : { project: id },
                                    )
                                }
                                onCreate={() => setProjectOpen(true)}
                            />
                    )}

                    <div>
                        {view !== "settings" && (
                            <>
                                <label className="tf2-search">
                                    <Search size={16} />
                                    <input
                                        aria-label="Tìm kiếm"
                                        placeholder="Tìm kiếm…"
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                    />
                                </label>

                                <button
                                    className="tf2-btn primary"
                                    type="button"
                                    onClick={() => openTask()}
                                >
                                    <Plus size={17} />
                                    <span>Thêm công việc</span>
                                </button>
                            </>
                        )}

                        <Link
                            to="/settings"
                            aria-label="Mở hồ sơ cá nhân"
                        >
                            <Avatar name={user.name} src={user.avatar} />
                        </Link>
                    </div>
                </header>

                <main className="tf2-content">
                    <Notice value={feedback} />

                    {view === "settings" ? (
                        <ProfilePage />
                    ) : (
                        <>
                            <div className="tf2-heading">
                                <div>
                                    <p className="tf2-eyebrow">
                                        MỖI NGÀY, MỘT BƯỚC TIẾN
                                    </p>
                                    <h1>
                                        {view === "projects"
                                            ? "Dự án của tôi"
                                            : view === "tasks"
                                                ? "Công việc của tôi"
                                                : "Không gian làm việc"}
                                    </h1>
                                    <p>
                                        Tổ chức rõ ràng, tập trung vào những điều quan trọng.
                                    </p>
                                </div>

                                <button
                                    className="tf2-btn primary"
                                    type="button"
                                    onClick={() => setProjectOpen(true)}
                                >
                                    <FolderPlus size={17} /> Tạo dự án
                                </button>
                            </div>

                            {view === "board" && !welcomeDismissed && (
                                <section className="tf2-welcome">
                                    <Sparkles size={28} />
                                    <div>
                                        <h2>Chào mừng bạn đến với TaskFlow!</h2>
                                        <p>
                                            Không gian riêng của bạn đã sẵn sàng.
                                            Hãy tạo dự án và công việc đầu tiên.
                                        </p>
                                        <button
                                            type="button"
                                            className="tf2-text-button"
                                            onClick={() => setProjectOpen(true)}
                                        >
                                            Tạo dự án đầu tiên →
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        className="tf2-icon"
                                        aria-label="Ẩn lời chào"
                                        onClick={() => act(dismissWelcome)}
                                    >
                                        <X size={17} />
                                    </button>
                                </section>
                            )}

                            {view === "board" && (
                                <DragBoard
                                    tasks={visibleTasks}
                                    renderTask={taskCard}
                                    onAddTask={() => openTask()}
                                    onError={(text) =>
                                        setFeedback({
                                            error: true,
                                            text,
                                        })
                                    }
                                    query={search}
                                />
                            )}

                            {view === "projects" && (
                                <>
                                    <div className="tf2-tabs">
                                        {[
                                            { value: "all", text: "Tất cả" },
                                            {
                                                value: "running",
                                                text: "Đang thực hiện",
                                            },
                                            { value: "done", text: "Hoàn thành" },
                                        ].map((tab) => (
                                            <button
                                                key={tab.value}
                                                type="button"
                                                aria-pressed={filter === tab.value}
                                                onClick={() => setFilter(tab.value)}
                                            >
                                                {tab.text}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="tf2-project-grid">
                                        {visibleProjects.map((project) => (
                                            <article
                                                className="tf2-card tf2-project"
                                                key={project.id}
                                            >
                                                <div className="tf2-task-top">
                                                    <span
                                                        className="tf2-project-icon"
                                                        style={{
                                                            color: project.color,
                                                            background: `${project.color}15`,
                                                        }}
                                                    >
                                                        <Folders size={23} />
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="tf2-icon"
                                                        aria-label={`Xóa dự án ${project.name}`}
                                                        onClick={() =>
                                                            setDeleting({
                                                                type: "project",
                                                                id: project.id,
                                                                title: project.name,
                                                            })
                                                        }
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>

                                                <h2>
                                                    <Link to={`/board?project=${project.id}`}>
                                                        {project.name}
                                                    </Link>
                                                </h2>

                                                <p>
                                                    {project.description ||
                                                        "Thêm công việc để bắt đầu dự án."}
                                                </p>

                                                <div className="tf2-progress-label">
                                                    <span>Tiến độ</span>
                                                    <strong>{progress(project.id)}%</strong>
                                                </div>

                                                <progress
                                                    max={100}
                                                    value={progress(project.id)}
                                                    style={{ accentColor: project.color }}
                                                />

                                                <small>
                                                    {dateLabel(project.startDate)}
                                                    {" — "}
                                                    {dateLabel(project.endDate)}
                                                </small>

                                                {project.members.length > 0 && (
                                                    <div className="tf2-member-count">
                                                        <Users size={15} />
                                                        {project.members.length} thành viên
                                                    </div>
                                                )}
                                            </article>
                                        ))}
                                    </div>

                                    {!visibleProjects.length && (
                                        <section className="tf2-empty">
                                            <Folders size={40} />
                                            <h2>
                                                {projects.length
                                                    ? "Không tìm thấy dự án phù hợp"
                                                    : "Dự án đầu tiên đang chờ bạn"}
                                            </h2>
                                            <p>
                                                Tạo dự án để gom mục tiêu, công việc
                                                và thành viên vào cùng một nơi.
                                            </p>
                                            <button
                                                className="tf2-btn primary"
                                                type="button"
                                                onClick={() => setProjectOpen(true)}
                                            >
                                                Tạo dự án mới
                                            </button>
                                        </section>
                                    )}
                                </>
                            )}

                            {view === "tasks" &&
                                (visibleTasks.length ? (
                                    <div className="tf2-task-grid">
                                        {visibleTasks.map(taskCard)}
                                    </div>
                                ) : (
                                    <section className="tf2-empty">
                                        <ClipboardList size={40} />
                                        <h2>Chưa có công việc phù hợp</h2>
                                        <p>
                                            Bắt đầu với một việc nhỏ và theo dõi tiến độ tại đây.
                                        </p>
                                        <button
                                            className="tf2-btn primary"
                                            type="button"
                                            onClick={() => openTask()}
                                        >
                                            {projects.length
                                                ? "Thêm công việc"
                                                : "Tạo dự án đầu tiên"}
                                        </button>
                                    </section>
                                ))}
                        </>
                    )}
                </main>
            </div>

            {projectOpen && (
                <ProjectDialog
                    onClose={() => setProjectOpen(false)}
                />
            )}

            {taskOpen && (
                <TaskDialog
                    projects={projects}
                    initial={editingTask}
                    selectedProject={selectedProject}
                    onClose={() => setTaskOpen(false)}
                />
            )}

            {deleting && (
                <Modal
                    title={
                        deleting.type === "project"
                            ? "Xóa dự án?"
                            : "Xóa công việc?"
                    }
                    onClose={() => setDeleting(null)}
                >
                    <p>
                        Bạn sắp xóa <strong>{deleting.title}</strong>.
                        {" "}
                        {deleting.type === "project" &&
                            "Các công việc trong dự án cũng sẽ bị xóa."}
                    </p>

                    <Notice value={feedback} />

                    <div className="tf2-actions">
                        <button
                            type="button"
                            autoFocus
                            className="tf2-btn light"
                            onClick={() => setDeleting(null)}
                        >
                            Giữ lại
                        </button>
                        <button
                            type="button"
                            className="tf2-btn danger"
                            onClick={() =>
                                act(() => {
                                    if (deleting.type === "project") {
                                        deleteProject(deleting.id);
                                    } else {
                                        deleteTask(deleting.id);
                                    }
                                    setDeleting(null);
                                })
                            }
                        >
                            Xóa {deleting.type === "project" ? "dự án" : "công việc"}
                        </button>
                    </div>
                </Modal>
            )}
        </div>
    );
}
