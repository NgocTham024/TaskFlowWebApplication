import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    Clock3,
    FileText,
    Folder,
    Kanban,
    List,
    Move,
    Play,
    Users,
} from "lucide-react";
import "../components/Navbar.css";
import "./Featurespage.css";
import PublicNavbar from "../components/PublicNavbar";


interface Feature {
  title: string;
  description: string;
  icon: ReactNode;
  iconClass: string;
}
const features: Feature[] = [
  {
    title: "Work Space",
    description:
      "Tạo và quản lý nhiều không gian làm việc riêng biệt cho từng dự án hoặc đội nhóm.",
    icon: <Folder size={24} />,
    iconClass: "feature-blue",
  },
  {
    title: "Management Board",
    description:
      "Tạo và quản lý các bảng công việc (Kanban) linh hoạt theo quy trình của bạn.",
    icon: <Kanban size={24} />,
    iconClass: "feature-green",
  },
  {
    title: "Quản lý danh sách và card",
    description:
      "Tạo danh sách công việc và quản lý card chi tiết với mô tả, checklist, nhãn, hạn chót và người phụ trách.",
    icon: <List size={24} />,
    iconClass: "feature-orange",
  },
  {
    title: "Kéo thả",
    description:
      "Dễ dàng kéo thả card giữa các cột để cập nhật trạng thái công việc nhanh chóng.",
    icon: <Move size={24} />,
    iconClass: "feature-yellow",
  },
  {
    title: "Collaboration",
    description:
      "Cộng tác hiệu quả với đội nhóm qua bình luận, đề cập, giao việc và thông báo tức thì.",
    icon: <Users size={24} />,
    iconClass: "feature-blue",
  },
  {
    title: "Timeline & Calendar",
    description:
      "Xem tiến độ công việc theo dòng thời gian và quản lý lịch, deadline trực quan.",
    icon: <Clock3 size={24} />,
    iconClass: "feature-pink",
  },
  {
    title: "Note",
    description:
      "Soạn thảo văn bản, chèn hình ảnh, video, bảng biểu và lưu trữ tất cả thông tin quan trọng.",
    icon: <FileText size={24} />,
    iconClass: "feature-purple",
  },
  {
    title: "Demo",
    description:
      "Khám phá cách TaskFlow hoạt động qua video demo và trải nghiệm giao diện trực tiếp.",
    icon: <Play size={24} />,
    iconClass: "feature-blue",
  },
];
export default function FeaturesPage() {
  return (
    <>
      <PublicNavbar />

      <main className="features-page">
        <section className="features-header">
          <h1>Tính năng nổi bật</h1>

          <h2>
            Đầy đủ công cụ để quản lý công việc{" "}
            <span>hiệu quả</span>
          </h2>

          <p>
            TaskFlow cung cấp tất cả những gì bạn cần để tổ chức công việc,
            <br />
            cộng tác với đội nhóm và hoàn thành mục tiêu đúng hạn.
          </p>
        </section>

        <section className="container-fluid px-5">
          <div className="row g-3">
            {features.map((feature) => (
              <div
                className="col-lg-3 col-md-6"
                key={feature.title}>
                <div className="feature-card">
                  <div className="feature-title">
                    <div className={`feature-icon ${feature.iconClass}`}>{feature.icon}</div>
                    <h3>{feature.title}</h3>
                  </div>
                  <p> {feature.description}</p>
                  <FeaturePreview title={feature.title} />

                  <Link to="/board" className="detail-link">Xem chi tiết
                    <ArrowRight size={20} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
interface FeaturePreviewProps {
  title: string;
}

function FeaturePreview({ title }: FeaturePreviewProps) {
  if (title === "Management Board") {
    return (
      <div className="preview-board">
        <div>
          <b>To Do</b>
          <div className="mini-task"></div>
          <div className="mini-task"></div>
        </div>

        <div>
          <b>In Progress</b>
          <div className="mini-task"></div>
          <div className="mini-task"></div>
        </div>

        <div>
          <b>Review</b>
          <div className="mini-task"></div>
        </div>

        <div>
          <b>Done</b>
          <div className="mini-task done"></div>
        </div>
      </div>
    );
  }

  if (title === "Kéo thả") {
    return (
      <div className="preview-board">
        <div>
          <b>To Do</b>
          <div className="mini-task"></div>
        </div>

        <div>
          <b>In Progress</b>
          <div className="mini-task dragging"></div>
        </div>

        <div>
          <b>Review</b>
          <div className="mini-task"></div>
        </div>

        <div>
          <b>Done</b>
          <div className="mini-task done"></div>
        </div>
      </div>
    );
  }
  if (title === "Demo") {
    return (
      <div className="demo-preview">
        <div className="demo-title">TaskFlow
          <br />
          Demo
        </div>

        <div className="play-button">
          <Play fill="white" size={25} />
        </div>
      </div>
    );
  }

  return (
    <div className="generic-preview">

      <div className="generic-line"></div>
      <div className="generic-line"></div>
      <div className="generic-line short"></div>

      <div className="generic-box">
        <div></div>
        <div></div>
        <div></div>
      </div>
    </div>
  );
}