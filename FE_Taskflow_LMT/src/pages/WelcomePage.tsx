import { useEffect, useRef, useState } from "react";
import {
    ArrowRight,
    Check,
    CheckCircle2,
    Sparkles,
    Users,
} from "lucide-react";
import Homepage from "./Homepage";
import "./WelcomePage.css";

const WELCOME_KEY = "taskflow.welcome.seen";

let enteredInMemory = false;

type Phase = "welcome" | "leaving" | "home";

function hasEntered() {
    try {
        return (
            enteredInMemory ||
            sessionStorage.getItem(WELCOME_KEY) === "1"
        );
    } catch {
        return enteredInMemory;
    }
}

export default function WelcomePage() {
    const [phase, setPhase] = useState<Phase>(() =>
        hasEntered() ? "home" : "welcome"
    );

    const [animateHome, setAnimateHome] = useState(false);

    const timerRef = useRef<number | null>(null);
    const enteringRef = useRef(false);
    const homeRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        return () => {
            if (timerRef.current !== null) {
                window.clearTimeout(timerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (phase !== "home" || !animateHome) return;

        window.scrollTo(0, 0);

        const heading =
            homeRef.current?.querySelector<HTMLElement>("main h1");

        if (!heading) return;

        const previousTabIndex = heading.getAttribute("tabindex");

        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });

        return () => {
            if (previousTabIndex === null) {
                heading.removeAttribute("tabindex");
            } else {
                heading.setAttribute("tabindex", previousTabIndex);
            }
        };
    }, [phase, animateHome]);

    function enterHome() {
        if (enteringRef.current) return;

        enteringRef.current = true;
        enteredInMemory = true;

        try {
            sessionStorage.setItem(WELCOME_KEY, "1");
        } catch {
            // Vẫn vào được trang chủ khi trình duyệt chặn lưu trữ.
        }

        const finish = () => {
            setAnimateHome(true);
            setPhase("home");
        };

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        if (reducedMotion) {
            finish();
            return;
        }

        setPhase("leaving");
        timerRef.current = window.setTimeout(finish, 320);
    }

    if (phase === "home") {
        return animateHome ? (
            <div ref={homeRef} className="tf-home-arrival">
                <Homepage />
            </div>
        ) : (
            <Homepage />
        );
    }

    return (
        <div
            className="tf-welcome-stage"
            data-leaving={phase === "leaving"}
        >
            <div className="tf-welcome-backdrop" aria-hidden="true">
                <i className="tf-welcome-glow glow-one" />
                <i className="tf-welcome-glow glow-two" />
                <div className="tf-welcome-grid" />
            </div>

            <aside className="tf-welcome-decor" aria-hidden="true">
                <div className="tf-welcome-note note-plan">
                    <span className="note-dot" />
                    <span>Ý tưởng thành kế hoạch</span>
                    <CheckCircle2 size={17} />
                </div>

                <div className="tf-welcome-note note-team">
                    <Users size={19} />
                    <span>Cùng nhau tiến về phía trước</span>
                </div>

                <div className="tf-welcome-note note-done">
                    <Check size={19} />
                    <span>Hoàn thành từng mục tiêu</span>
                </div>
            </aside>

            <main
                className="tf-welcome-content"
                aria-busy={phase === "leaving"}
            >
                <div className="tf-welcome-brand">
                    <span className="tf-welcome-logo">
                        <Check
                            size={27}
                            strokeWidth={3.5}
                            aria-hidden="true"
                        />
                    </span>

                    <span>
                        Task<b>Flow</b>
                    </span>
                </div>

                <p className="tf-welcome-eyebrow">
                    <Sparkles size={15} aria-hidden="true" />
                    KHỞI ĐẦU MỘT NGÀY HIỆU QUẢ
                </p>

                <h1>
                    Chào mừng bạn đến với
                    <br />
                    <span>TaskFlow.</span>
                </h1>

                <p className="tf-welcome-description">
                    Từ ý tưởng đầu tiên đến mục tiêu hoàn thành — TaskFlow
                    giúp bạn tổ chức công việc, kết nối đội nhóm và giữ mọi
                    kế hoạch trong tầm tay.
                </p>

                <button
                    type="button"
                    className="tf-welcome-enter"
                    aria-disabled={phase === "leaving"}
                    onClick={enterHome}
                >
                    Khám phá TaskFlow
                    <ArrowRight size={20} aria-hidden="true" />
                </button>

                <p className="tf-welcome-hint">
                    Một không gian gọn gàng, cho những ý tưởng lớn.
                </p>

                <div className="tf-welcome-features">
                    {[
                        "Tổ chức rõ ràng",
                        "Cộng tác dễ dàng",
                        "Theo dõi trực quan",
                    ].map((label) => (
                        <span key={label}>
                            <CheckCircle2 size={15} aria-hidden="true" />
                            {label}
                        </span>
                    ))}
                </div>
            </main>

            <footer className="tf-welcome-footer">
                <span>CÙNG LÀM VIỆC TỐT HƠN.</span>
                <small>
                    TaskFlow — Cùng làm việc tốt hơn mỗi ngày
                </small>
            </footer>
        </div>
    );
}