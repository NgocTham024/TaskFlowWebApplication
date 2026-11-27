import { ArrowRight, BarChart3, BookOpen, Eye, Grid2X2, Play, PlaySquare, Search } from "lucide-react";
import { useState } from "react";
import "./ResourcesPage.css";
import "../components/Navbar.css";
import ResourceTypeDropdown from "../components/ResourceTypeDropdown";
import PublicNavbar from "../components/PublicNavbar";

type ResourceType = "Hướng dẫn" | "Video" | "Case study";

interface Resource {
    id: number;
    title: string;
    description: string;
    type: ResourceType;
    imageClass: string;
    time: string;
}
const resources: Resource[] = [
    {
        id: 1,
        title: "Bắt đầu với TaskFlow",
        description:
            "Hướng dẫn chi tiết để bạn làm quen và bắt đầu sử dụng TaskFlow.",
        type: "Hướng dẫn",
        imageClass: "resource-img-1",
        time: "12 phút đọc",
    },
    {
        id: 2,
        title: "Quản lý dự án hiệu quả với Kanban",
        description:
            "Xem cách tổ chức công việc khoa học với bảng Kanban.",
        type: "Video",
        imageClass: "resource-img-2",
        time: "12 phút đọc",
    },
    {
        id: 3,
        title: "Mẫu kế hoạch dự án",
        description:
            "Mẫu kế hoạch dự án chuyên nghiệp, dễ dàng tùy chỉnh.",
        type: "Hướng dẫn",
        imageClass: "resource-img-3",
        time: "Excel / Google Sheets",
    },
    {
        id: 4,
        title: "Case Study: Tăng 40% năng suất với TaskFlow",
        description:
            "Câu chuyện thành công của đội ngũ Marketing tại công ty XYZ.",
        type: "Case study",
        imageClass: "resource-img-4",
        time: "12 phút đọc",
    },
    {
        id: 5,
        title: "Tích hợp và tự động hóa với TaskFlow",
        description:
            "Kết nối TaskFlow với các công cụ bạn đang sử dụng.",
        type: "Hướng dẫn",
        imageClass: "resource-img-5",
        time: "12 phút đọc",
    },
    {
        id: 6,
        title: "Tùy chỉnh Workflow theo nhu cầu",
        description:
            "Hướng dẫn tùy chỉnh quy trình làm việc phù hợp với đội nhóm.",
        type: "Video",
        imageClass: "resource-img-6",
        time: "12 phút đọc",
    },
    {
        id: 7,
        title: "Theo dõi tiến độ dự án",
        description:
            "Cách sử dụng Timeline & Calendar để theo dõi tiến độ dự án hiệu quả.",
        type: "Hướng dẫn",
        imageClass: "resource-img-7",
        time: "12 phút đọc",
    },
    {
        id: 8,
        title: "TaskFlow giúp cải thiện quy trình làm việc",
        description:
            "Tìm hiểu cách một team nhỏ đã tối ưu hóa quy trình và đạt kết quả vượt trội.",
        type: "Case study",
        imageClass: "resource-img-8",
        time: "12 phút đọc",
    },
];
export default function ResourcesPage() {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("Tất cả loại");
    const [activeTab, setActiveTab] = useState("Tất cả");

    const filteredResources = resources.filter((resource) => {
        const matchSearch = resource.title.toLowerCase().includes(search.toLowerCase())
            || resource.description.toLowerCase().includes(search.toLowerCase());

        const matchCategory = category === "Tất cả loại" || resource.type === category;

        const matchTab = activeTab === "Tất cả" || resource.type === activeTab;

        return matchSearch && matchCategory && matchTab;
    });

    return (
        <>
            {/* ── navbar ── */}
            <PublicNavbar />
            {/* page */}

            <main className="resources-page">
                {/* header */}

                <section className="resources-header">
                    <div className="resources-illustration">
                        <img src="/src/asserts/file-icon.png" alt="Tài nguyên TaskFlow" />
                    </div>

                    <div className="resources-heading">
                        <h1>Tài nguyên</h1>
                        <h2>Kiến thức và tài liệu{" "}<span>hữu ích</span></h2>

                        <p>Khám phá bộ tài liệu, hướng dẫn và nguồn cảm hứng giúp bạn
                            <br />làm việc hiệu quả hơn với TaskFlow.
                        </p>
                        {/* search */}
                        <section className="resource-search">

                            <div className="search-box">
                                <Search size={25} />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm tài nguyên"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)} />
                            </div>
                            <ResourceTypeDropdown
                                value={category}
                                onChange={setCategory}
                            />
                        </section>
                    </div>
                </section>

                {/* tabs */}

                <section className="resource-tabs">
                    <button
                        className={activeTab === "Tất cả" ? "active" : ""}
                        onClick={() => setActiveTab("Tất cả")}>
                        <Grid2X2 size={24} />Tất cả
                    </button>

                    <button
                        className={activeTab === "Hướng dẫn" ? "active" : ""}
                        onClick={() => setActiveTab("Hướng dẫn")}>
                        <BookOpen size={24} />Hướng dẫn
                    </button>

                    <button
                        className={activeTab === "Video" ? "active" : ""}
                        onClick={() => setActiveTab("Video")}>
                        <PlaySquare size={24} />Video
                    </button>
                    <button
                        className={activeTab === "Case study" ? "active" : ""}
                        onClick={() => setActiveTab("Case study")}>
                        <BarChart3 size={24} />Case Study
                    </button>
                </section>
                {/* card */}

                <section className="container-fluid px-4">
                    <div className="row g-3">
                        {filteredResources.map((resource) => (
                            <div className="col-lg-3 col-md-6" key={resource.id}>
                                <div className="resource-card">
                                    <div className="resource-main">

                                        {/* img */}

                                        <div className={`resource-image ${resource.imageClass}`}>
                                            {resource.type === "Video" && (
                                                <div className="resource-play">
                                                    <Play fill="white" size={25} />
                                                </div>
                                            )}
                                        </div>
                                        {/* content */}

                                        <div className="resource-content">
                                            <span
                                                className={`resource-badge ${getBadgeClass(resource.type)}`}>{resource.type}
                                            </span>
                                            <h3>{resource.title}</h3>
                                            <p>{resource.description}</p>
                                        </div>
                                    </div>
                                    {/* footer*/}
                                    <div className="resource-footer">
                                        <span>{resource.time}</span>
                                        <span className="views">
                                            <Eye size={18} />1.2K
                                        </span>
                                        <ArrowRight size={23} className="resource-arrow" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </>
    );
}
function getBadgeClass(type: ResourceType) {
    if (type === "Video") {
        return "badge-video";
    }
    if (type === "Case study") {
        return "badge-case";
    }
    return "badge-guide";
}