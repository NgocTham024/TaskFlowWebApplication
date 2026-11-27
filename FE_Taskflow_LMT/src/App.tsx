import "./App.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "./components/PageTransition.css";

import type { ReactNode } from "react";
import {
    createBrowserRouter,
    createRoutesFromElements,
    Navigate,
    Outlet,
    redirect,
    Route,
    RouterProvider,
} from "react-router-dom";

import { WorkspaceHistory } from "./components/PublicNavbar";

import WelcomePage from "./pages/WelcomePage";
import Featurespage from "./pages/Featurespage";
import ResourcesPage from "./pages/ResourcesPage";
import AuthPage from "./pages/AuthPage";

import {
    AboutPage,
    Workspace,
    ForgotPasswordPage,
    LogoutSuccessPage,
    ResetPasswordPage,
} from "./extension/TaskFlowPages";

import {
    useTaskFlow,
} from "./extension/store";
import { ensureBackendSession } from "./services/backendSession";

function RequireAccount({
    children,
}: {
    children: ReactNode;
}) {
    const { user } = useTaskFlow();

    return user ? children : <Navigate to="/login" replace />;
}

// Kiểm tra trước khi mở trang để tránh hiện trang trống
// trong lúc chuyển hướng sang đăng nhập.
async function requireAccountLoader() {
    const authenticated = await ensureBackendSession();
    if (!authenticated) {
        return redirect("/login");
    }

    return null;
}

function AppLayout() {
    return (
        <div className="tf-page-transition">
            <WorkspaceHistory />
            <Outlet />
        </div>
    );
}

// Áp dụng chuyển cảnh chung cho Link, navigate
// và nút quay lại/tiến tới của trình duyệt.
function enablePageTransitions(
    router: ReturnType<typeof createBrowserRouter>
) {
    const subscribe = router.subscribe.bind(router);

    router.subscribe = (listener) => {
        let previous = router.state.location;

        return subscribe((state, options) => {
            const from = previous;
            previous = state.location;

            // Màn chào lần đầu đã có hiệu ứng riêng.
            let enteringWelcome = false;

            if (state.location.pathname === "/") {
                try {
                    enteringWelcome =
                        sessionStorage.getItem(
                            "taskflow.welcome.seen"
                        ) !== "1";
                } catch {
                    enteringWelcome = true;
                }
            }

            const animate =
                from.pathname !== state.location.pathname &&
                !enteringWelcome &&
                typeof document.startViewTransition === "function" &&
                !window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches;

            listener(state, {
                ...options,
                viewTransitionOpts: animate
                    ? {
                        currentLocation: from,
                        nextLocation: state.location,
                    }
                    : undefined,
            });
        });
    };

    return router;
}

const router = enablePageTransitions(
    createBrowserRouter(
        createRoutesFromElements(
            <Route
                element={<AppLayout />}
                hydrateFallbackElement={
                    <div className="tf-page-transition" />
                }
            >
                <Route index element={<WelcomePage />} />

                <Route
                    path="/features"
                    element={<Featurespage />}
                />

                <Route
                    path="/resources"
                    element={<ResourcesPage />}
                />

                <Route
                    path="/about"
                    element={<AboutPage />}
                />

                <Route
                    path="/start"
                    loader={async () => {
                        const authenticated = await ensureBackendSession();
                        if (authenticated) {
                            return redirect("/board");
                        }

                        return redirect("/register");
                    }}
                />

                <Route
                    path="/login"
                    element={
                        <AuthPage key="login" mode="login" />
                    }
                />

                <Route
                    path="/register"
                    element={
                        <AuthPage key="register" mode="register" />
                    }
                />

                <Route
                    path="/forgot-password"
                    element={<ForgotPasswordPage />}
                />

                <Route
                    path="/reset-password"
                    element={<ResetPasswordPage />}
                />

                <Route
                    path="/logout-success"
                    element={<LogoutSuccessPage />}
                />

                <Route
                    path="/board"
                    loader={requireAccountLoader}
                    element={
                        <RequireAccount>
                            <Workspace key="board" view="board" />
                        </RequireAccount>
                    }
                />

                <Route
                    path="/projects"
                    loader={requireAccountLoader}
                    element={
                        <RequireAccount>
                            <Workspace key="projects" view="projects" />
                        </RequireAccount>
                    }
                />

                <Route
                    path="/tasks"
                    loader={requireAccountLoader}
                    element={
                        <RequireAccount>
                            <Workspace key="tasks" view="tasks" />
                        </RequireAccount>
                    }
                />

                <Route
                    path="/settings"
                    loader={requireAccountLoader}
                    element={
                        <RequireAccount>
                            <Workspace key="settings" view="settings" />
                        </RequireAccount>
                    }
                />

                <Route
                    path="*"
                    loader={() => redirect("/")}
                />
            </Route>
        )
    )
);

export default function App() {
    return <RouterProvider router={router} />;
}