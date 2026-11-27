import { useEffect } from "react";

import {
    Link,
    NavLink,
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    Check,
    LayoutDashboard,
    LogOut,
} from "lucide-react";

import { useTaskFlow } from "../extension/store";
import type { Project } from "../extension/store";

import "./PublicNavbar.css";

const links = [
    { to: "/", label: "Trang chủ" },
    { to: "/features", label: "Tính năng" },
    { to: "/resources", label: "Tài nguyên" },
    { to: "/about", label: "Về chúng tôi" },
];

function lastSpace(
    userId: string,
    projects: Project[],
): string {
    try {
        const saved = sessionStorage.getItem(
            `taskflow.last-space.${userId}`,
        );

        if (!saved) return "/board";

        const url = new URL(saved, window.location.origin);

        if (
            url.origin !== window.location.origin ||
            url.pathname !== "/board"
        ) {
            return "/board";
        }

        const project = url.searchParams.get("project");

        return project &&
            projects.some((item) => item.id === project)
            ? `/board?project=${encodeURIComponent(project)}`
            : "/board";
    } catch {
        return "/board";
    }
}

// Ghi nhớ board đang mở theo từng tài khoản.
export function WorkspaceHistory() {
    const { user, projects } = useTaskFlow();
    const { pathname, search } = useLocation();
    const userId = user?.id;

    useEffect(() => {
        if (!userId || pathname !== "/board") return;

        const project = new URLSearchParams(search).get("project");

        const path =
            project && projects.some((item) => item.id === project)
                ? `/board?project=${encodeURIComponent(project)}`
                : "/board";

        try {
            sessionStorage.setItem(
                `taskflow.last-space.${userId}`,
                path,
            );
        } catch {
            // Vẫn mở được workspace nếu trình duyệt chặn ghi nhớ.
        }
    }, [userId, pathname, search, projects]);

    return null;
}

export default function PublicNavbar() {
    const { user, projects } = useTaskFlow();
    const navigate = useNavigate();

    const initials = user?.name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((word) => word[0])
        .join("")
        .toUpperCase();

    return (
        <nav
            className="tf-navbar"
            aria-label="Điều hướng chính"
        >
            <div className="tf-navbar-inner">
                <Link
                    to="/"
                    className="tf-navbar-brand"
                    aria-label="TaskFlow — Trang chủ"
                >
                    <span className="tf-navbar-logo-icon">
                        <Check
                            size={21}
                            strokeWidth={3.5}
                            aria-hidden="true"
                        />
                    </span>

                    <span className="tf-navbar-wordmark">Task<span>Flow</span></span>
                </Link>

                <div className="tf-navbar-links">
                    {links.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            end={link.to === "/"}
                            className={({ isActive }) =>
                                `tf-navbar-link${isActive ? " is-active" : ""
                                }`
                            }
                        >
                            {link.label}
                        </NavLink>
                    ))}
                </div>

                <div
                    className={`tf-navbar-actions${user ? " is-authenticated" : ""
                        }`}
                >
                    {user ? (
                        <>
                            <Link
                                to={lastSpace(user.id, projects)}
                                className="
                  tf-navbar-action
                  tf-navbar-primary
                  tf-navbar-space
                "
                            >
                                <LayoutDashboard
                                    size={16}
                                    aria-hidden="true"
                                />
                                TaskFlow của bạn
                            </Link>

                            <Link
                                to="/settings"
                                className="tf-navbar-profile"
                                aria-label={`Thông tin tài khoản ${user.name}`}
                            >
                                {user.avatar ? (
                                    <img
                                        className="tf-navbar-avatar"
                                        src={user.avatar}
                                        alt=""
                                    />
                                ) : (
                                    <span
                                        className="tf-navbar-avatar"
                                        aria-hidden="true"
                                    >
                                        {initials}
                                    </span>
                                )}

                                <span className="tf-navbar-user-meta">
                                    <strong>{user.name}</strong>
                                    <small>
                                        {user.email ||
                                            user.phone ||
                                            `@${user.username}`}
                                    </small>
                                </span>
                            </Link>

                            <button
                                type="button"
                                className="
                  tf-navbar-action
                  tf-navbar-logout
                "
                                onClick={() =>
                                    navigate("/logout-success", {
                                        replace: true,
                                    })
                                }
                            >
                                <LogOut size={16} aria-hidden="true" />
                                Đăng xuất
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="tf-navbar-action tf-navbar-primary"
                            >
                                Đăng nhập
                            </Link>

                            <Link
                                to="/register"
                                className="tf-navbar-action tf-navbar-primary"
                            >
                                Đăng ký
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}