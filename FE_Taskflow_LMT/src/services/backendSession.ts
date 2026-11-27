import { getCurrentUser as getUserFromApi } from "./authApi";
import { ApiError, refreshSession } from "./apiClient";
import { getAccessToken, clearAccessToken } from "./tokenStorage";
import { getCurrentUser, setBackendUser } from "../extension/store";

let sessionRequest: Promise<boolean> | null = null;

async function loadBackendSession(): Promise<boolean> {
    if (!getAccessToken()) {
        const restored = await refreshSession();
        if (!restored) {
            setBackendUser(null);
            return false;
        }
    }

    try {
        const user = await getUserFromApi();
        setBackendUser(user);
        return true;
    } catch (error) {
        clearAccessToken();
        setBackendUser(null);
        if (error instanceof ApiError && error.status === 401) {
            return false;
        }

        throw error;
    }
}

export async function ensureBackendSession(): Promise<boolean> {
    if (getAccessToken() && getCurrentUser()) {
        return true;
    }

    if (sessionRequest === null) {
        sessionRequest = loadBackendSession();
    }

    try {
        const authenticated = await sessionRequest;
        return authenticated;
    } finally {
        sessionRequest = null;
    }
}
