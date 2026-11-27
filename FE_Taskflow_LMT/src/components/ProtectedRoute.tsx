import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { refreshSession } from "../services/apiClient";
import { getAccessToken } from "../services/tokenStorage";

interface ProtectedRouteProps {
    children: ReactNode;
}

export default function ProtectedRoute({
    children,
}: ProtectedRouteProps) {
    const [checking, setChecking] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function checkSession() {
            try {
                let valid = Boolean(getAccessToken());

                if (!valid) {
                    valid = await refreshSession();
                }

                if (active) {
                    setAuthenticated(valid);
                }
            } catch {
                if (active) {
                    setError("Không thể kiểm tra phiên đăng nhập.");
                }
            } finally {
                if (active) {
                    setChecking(false);
                }
            }
        }

        checkSession();

        return () => {
            active = false;
        };
    }, []);

    if (checking) {
        return <p>Đang kiểm tra đăng nhập...</p>;
    }

    if (error) {
        return <p>{error}</p>;
    }

    if (!authenticated) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}