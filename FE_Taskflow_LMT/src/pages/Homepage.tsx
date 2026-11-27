import { Link } from "react-router-dom";
import {
    CircleCheck,
    Play,
    ShieldCheck,
    Users,
} from "lucide-react";
import "../components/Navbar.css";
import "./Homepage.css";
import PublicNavbar from "../components/PublicNavbar";

export default function Homepage() {
    return (
        <div className="homepage">
            {/* ── Navbar ── */}
            <PublicNavbar />

            {/* ── Hero ── */}
            <main className="homepage-hero">
                <div className="homepage-hero-inner">
                    {/* Left */}
                    <div className="homepage-hero-content">
                        <h1 className="hero-title">Quản lý công việc</h1>
                        <h2 className="hero-subtitle">Hiệu quả, dễ dàng</h2>
                        <p className="hero-desc">
                            TaskFlow giúp bạn và đội nhóm tổ chức công việc,<br />
                            theo dõi tiến độ và hoàn thành mục tiêu nhanh hơn.
                        </p>

                        <div className="hero-actions">
                            <Link to="/start" className="btn-hero-primary">Bắt đầu</Link>
                            <button className="btn-hero-secondary">
                                <Play size={18} className="play-icon" />
                                Xem video giới thiệu
                            </button>
                        </div>

                        <div className="hero-badges">
                            <div className="hero-badge">
                                <CircleCheck size={22} className="badge-icon" />
                                <span>Dễ sử dụng</span>
                            </div>
                            <div className="hero-badge">
                                <Users size={22} className="badge-icon" />
                                <span>Làm việc nhóm</span>
                            </div>
                            <div className="hero-badge">
                                <ShieldCheck size={22} className="badge-icon" />
                                <span>Bảo mật dữ liệu</span>
                            </div>
                        </div>
                    </div>

                    {/* Right */}
                    <div className="homepage-hero-visual">
                        <BoardPreview />
                    </div>
                </div>
            </main>
        </div>
    );
}

/* ── Board Preview ── */
function BoardPreview() {
    const columns = [
        { title: "To Do",       count: 16, color: "#94a3b8" },
        { title: "In Progress", count: 11, color: "#f59e0b" },
        { title: "Review",      count: 4,  color: "#8b5cf6" },
        { title: "Done",        count: 3,  color: "#10b981" },
    ];
    return (
        <div className="board-preview">
            <div className="board-preview-header">
                <div className="board-preview-logo">✓</div>
                <span className="board-preview-title">Website Redesign</span>
                <div className="board-preview-avatars">
                    <span className="bp-avatar" style={{ background: "#ef4444" }}>A</span>
                    <span className="bp-avatar" style={{ background: "#3b82f6" }}>B</span>
                    <span className="bp-avatar" style={{ background: "#10b981" }}>C</span>
                </div>
                <span className="bp-dots">···</span>
            </div>
            <div className="board-preview-body">
                <div className="board-preview-sidebar">
                    <span className="bp-sidebar-icon active">⊞</span>
                    <span className="bp-sidebar-icon">☰</span>
                    <span className="bp-sidebar-icon">◷</span>
                    <span className="bp-sidebar-icon">👤</span>
                </div>
                <div className="board-preview-columns">
                    {columns.map((col) => (
                        <div className="bp-column" key={col.title}>
                            <div className="bp-column-header">
                                <span className="bp-col-dot" style={{ background: col.color }} />
                                <span className="bp-col-title">{col.title}</span>
                                <span className="bp-col-count">{col.count}</span>
                            </div>
                            <div className="bp-cards">
                                {[...Array(3)].map((_, i) => (
                                    <div className="bp-card" key={i}>
                                        <div className="bp-card-bar" style={{ background: col.color, opacity: 0.3 + i * 0.2 }} />
                                        <div className="bp-card-avatar" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}