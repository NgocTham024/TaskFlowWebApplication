import { useSyncExternalStore } from "react";
import type { CurrentUser } from "../services/authApi";
import {
    logoutAccount,
    updateProfileApi,
    uploadAvatarApi,
    deleteAvatarApi,
} from "../services/authApi";
import { clearAccessToken } from "../services/tokenStorage";

export interface UserProfile {
    id: string;
    name: string;
    username: string;
    email: string;
    phone: string;
    avatar: string;
    twoFactorEnabled: number;
}

export interface Project {
    id: string;
    name: string;
    description: string;
    color: string;
    startDate: string;
    endDate: string;
    members: string[];
    createdAt: string;
}

export interface WorkTask {
    id: string;
    projectId: string;
    title: string;
    description: string;
    status: "todo" | "doing" | "done";
    priority: "low" | "medium" | "high";
    dueDate: string;
}

interface Account {
    profile: UserProfile;
    salt: string;
    passwordHash: string;
}

interface WorkspaceData {
    projects: Project[];
    tasks: WorkTask[];
    welcomeDismissed: boolean;
}

interface Database {
    version: 1;
    accounts: Account[];
    workspaces: Record<string, WorkspaceData>;
}

interface Snapshot extends WorkspaceData {
    user: UserProfile | null;
}

interface ResetRequest {
    token: string;
    userId: string;
    expiresAt: number;
}

const DATA_KEY = "taskflow.v2.database";
const SESSION_KEY = "taskflow.v2.session";
const RESET_KEY = "taskflow.v2.reset";

const listeners = new Set<() => void>();

function blankWorkspace(): WorkspaceData {
    return {
        projects: [],
        tasks: [],
        welcomeDismissed: false,
    };
}

function loadDatabase(): Database {
    try {
        const raw = localStorage.getItem(DATA_KEY);
        const parsed = raw ? JSON.parse(raw) : null;

        if (
            parsed?.version === 1 &&
            Array.isArray(parsed.accounts) &&
            parsed.workspaces &&
            typeof parsed.workspaces === "object"
        ) {
            return parsed;
        }
    } catch {
        // Chưa có dữ liệu hoặc dữ liệu không còn hợp lệ.
    }

    return {
        version: 1,
        accounts: [],
        workspaces: {},
    };
}

let database = loadDatabase();
let backendUser: UserProfile | null = null;

function makeSnapshot(): Snapshot {
    let workspace = blankWorkspace();

    if (backendUser !== null) {
        const savedWorkspace = database.workspaces[backendUser.id];
        if (savedWorkspace) {
            workspace = savedWorkspace;
        }
    }

    return {
        user: backendUser,
        ...workspace,
    };
}

let snapshot = makeSnapshot();

function publish() {
    snapshot = makeSnapshot();
    listeners.forEach((listener) => listener());
}

function commit(next: Database) {
    try {
        localStorage.setItem(DATA_KEY, JSON.stringify(next));
    } catch {
        throw new Error(
            "Không thể lưu dữ liệu. Hãy cho phép trình duyệt lưu trữ hoặc chọn ảnh đại diện nhỏ hơn.",
        );
    }

    database = next;
    publish();
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

window.addEventListener("storage", (event) => {
    if (
        event.key === DATA_KEY ||
        event.key === SESSION_KEY ||
        event.key === null
    ) {
        database = loadDatabase();
        publish();
    }
});

export function useTaskFlow(): Snapshot {
    return useSyncExternalStore(subscribe, () => snapshot);
}

function currentAccount(): Account {
    const account = database.accounts.find(
        (item) => item.profile.id === snapshot.user?.id,
    );

    if (!account) {
        throw new Error("Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.");
    }

    return account;
}

export function normalizeIdentifier(value: string): string {
    const trimmed = value.trim().toLowerCase();

    return trimmed.includes("@")
        ? trimmed
        : trimmed.replace(/[\s.-]/g, "").replace(/^\+84/, "0");
}

export function isValidIdentifier(value: string): boolean {
    const identifier = normalizeIdentifier(value);

    return (
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier) ||
        /^0\d{9}$/.test(identifier)
    );
}

function findAccount(identifier: string) {
    const normalized = normalizeIdentifier(identifier);

    return database.accounts.find(
        ({ profile }) =>
            (Boolean(profile.email) &&
                profile.email.toLowerCase() === normalized) ||
            (Boolean(profile.phone) &&
                normalizeIdentifier(profile.phone) === normalized),
    );
}

function randomToken(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(24));

    return Array.from(bytes, (value) =>
        value.toString(16).padStart(2, "0"),
    ).join("");
}

async function hashPassword(
    password: string,
    salt: string,
): Promise<string> {
    const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveBits"],
    );

    const bits = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: new TextEncoder().encode(salt),
            iterations: 100_000,
            hash: "SHA-256",
        },
        material,
        256,
    );

    return Array.from(new Uint8Array(bits), (value) =>
        value.toString(16).padStart(2, "0"),
    ).join("");
}

function startSession(userId: string, remember: boolean) {
    try {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        if (remember) {
            localStorage.setItem(SESSION_KEY, userId);
        } else {
            sessionStorage.setItem(SESSION_KEY, userId);
        }
    } catch {
        throw new Error(
            "Trình duyệt đang chặn lưu phiên đăng nhập. Vui lòng cho phép lưu trữ.",
        );
    }

    publish();
}

async function createAccount(
    name: string,
    identifier: string,
    password: string,
): Promise<UserProfile> {
    const key = normalizeIdentifier(identifier);

    if (name.trim().length < 2) {
        throw new Error("Họ tên cần ít nhất 2 ký tự.");
    }

    if (!isValidIdentifier(key)) {
        throw new Error("Email hoặc số điện thoại chưa hợp lệ.");
    }

    if (password.length < 8) {
        throw new Error("Mật khẩu cần ít nhất 8 ký tự.");
    }

    if (findAccount(key)) {
        throw new Error(
            "Số điện thoại hoặc Email đã được sử dụng! Vui lòng sử dụng tài khoản khác.",
        );
    }

    const salt = randomToken();
    const passwordHash = await hashPassword(password, salt);

    if (findAccount(key)) {
        throw new Error("Email hoặc số điện thoại đã được sử dụng.");
    }

    const id = crypto.randomUUID();

    const profile: UserProfile = {
        id,
        name: name.trim(),
        username: `user_${id.replaceAll("-", "").slice(0, 8)}`,
        email: key.includes("@") ? key : "",
        phone: key.includes("@") ? "" : key,
        avatar: "",
        twoFactorEnabled: 0,
    };

    commit({
        ...database,
        accounts: [
            ...database.accounts,
            { profile, salt, passwordHash },
        ],
        workspaces: {
            ...database.workspaces,
            [id]: blankWorkspace(),
        },
    });

    return profile;
}

export async function register(
    name: string,
    identifier: string,
    password: string,
): Promise<UserProfile> {
    const profile = await createAccount(name, identifier, password);
    startSession(profile.id, false);
    return profile;
}

export async function login(
    identifier: string,
    password: string,
    remember: boolean,
): Promise<UserProfile> {
    const key = normalizeIdentifier(identifier);

    // Giữ tài khoản mẫu của bản trước.
    if (
        !findAccount(key) &&
        (key === "demo@taskflow.vn" || key === "0901234567") &&
        password === "Taskflow123"
    ) {
        await createAccount("TaskFlow Demo", key, password);
    }

    const account = findAccount(key);

    if (
        !account ||
        (await hashPassword(password, account.salt)) !== account.passwordHash
    ) {
        throw new Error("Email/số điện thoại hoặc mật khẩu chưa đúng.");
    }

    startSession(account.profile.id, remember);
    return account.profile;
}

export function setBackendUser(user: CurrentUser | null): void {
    if (user === null) {
        backendUser = null;
    } else {
        const BASE_URL = import.meta.env.VITE_API_URL?.replace("/api", "") ?? "";
        const rawAvatar = user.avatar ?? "";
        backendUser = {
            id: "backend:" + user.userId,
            name: user.fullName || user.username,
            username: user.username,
            // Email nội bộ dùng cho tài khoản Facebook chưa cấp quyền email,
            // không hiển thị địa chỉ giả này cho người dùng.
            email: user.email.endsWith("@social.local") ? "" : user.email,
            phone: user.phone ?? "",
            avatar: rawAvatar.startsWith("/") ? BASE_URL + rawAvatar : rawAvatar,
            twoFactorEnabled: user.twoFactorEnabled ?? 0,
        };
    }

    publish();
}

export function setTwoFactorEnabled(userId: string, enabled: boolean): void {
    if (backendUser?.id === userId) {
        backendUser = { ...backendUser, twoFactorEnabled: enabled ? 1 : 0 };
        publish();
    }
}

export async function logout(): Promise<void> {
    await logoutAccount();
    backendUser = null;
    clearAccessToken();

    try {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
    } finally {
        publish();
    }
}

export async function updateProfile(input: {
    name: string;
    username: string;
    phone: string;
}): Promise<void> {
    if (input.name.trim().length < 2) {
        throw new Error("Họ tên cần ít nhất 2 ký tự.");
    }

    const username = input.username.trim().replace(/^@/, "");

    if (!/^[a-zA-Z0-9_]{3,30}/.test(username)) {
        throw new Error("Username gồm 3–30 chữ cái không dấu, số hoặc dấu gạch dưới.");
    }

    const result = await updateProfileApi({
        username,
        phone: input.phone.trim() || undefined,
        fullName: input.name.trim(),
    });

    if (backendUser !== null) {
        const BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace("/api", "");
        const rawAvatar = result.user.avatar ?? "";
        backendUser = {
            ...backendUser,
            name: result.user.fullName || result.user.username,
            username: result.user.username,
            phone: result.user.phone ?? "",
            avatar: rawAvatar.startsWith("/") ? BASE_URL + rawAvatar : rawAvatar,
        };
        publish();
    }
}

export async function uploadAvatar(file: File): Promise<void> {
    const result = await uploadAvatarApi(file);

    if (backendUser !== null) {
        const BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace("/api", "");
        const rawAvatar = result.avatar ?? "";
        backendUser = {
            ...backendUser,
            avatar: rawAvatar.startsWith("/") ? BASE_URL + rawAvatar : rawAvatar,
        };
        publish();
    }
}

export async function deleteAvatar(): Promise<void> {
    await deleteAvatarApi();

    if (backendUser !== null) {
        backendUser = { ...backendUser, avatar: "" };
        publish();
    }
}

function resetRequests(): ResetRequest[] {
    try {
        return JSON.parse(
            sessionStorage.getItem(RESET_KEY) ?? "[]",
        ).filter(
            (item: ResetRequest) => item.expiresAt > Date.now(),
        );
    } catch {
        return [];
    }
}

export async function changePassword(
    current: string,
    next: string,
): Promise<void> {
    const account = currentAccount();

    if (
        (await hashPassword(current, account.salt)) !== account.passwordHash
    ) {
        throw new Error("Mật khẩu hiện tại chưa đúng.");
    }

    if (next.length < 8) {
        throw new Error("Mật khẩu mới cần ít nhất 8 ký tự.");
    }

    if (next === current) {
        throw new Error("Hãy chọn mật khẩu khác mật khẩu hiện tại.");
    }

    const salt = randomToken();
    const passwordHash = await hashPassword(next, salt);

    if (snapshot.user?.id !== account.profile.id) {
        throw new Error("Phiên đăng nhập đã thay đổi. Vui lòng thử lại.");
    }

    commit({
        ...database,
        accounts: database.accounts.map((item) =>
            item.profile.id === account.profile.id
                ? { ...item, salt, passwordHash }
                : item,
        ),
    });

    sessionStorage.setItem(
        RESET_KEY,
        JSON.stringify(
            resetRequests().filter(
                (item) => item.userId !== account.profile.id,
            ),
        ),
    );
}

export async function requestPasswordReset(
    email: string,
): Promise<{ demoResetUrl: string | null }> {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new Error("Vui lòng nhập email hợp lệ.");
    }

    const account = findAccount(email);

    if (!account || !account.profile.email) {
        return { demoResetUrl: null };
    }

    const token = randomToken();

    const requests = resetRequests().filter(
        (item) => item.userId !== account.profile.id,
    );

    requests.push({
        token,
        userId: account.profile.id,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });

    sessionStorage.setItem(RESET_KEY, JSON.stringify(requests));

    return {
        demoResetUrl: `/reset-password?token=${token}`,
    };
}

export async function applyPasswordReset(
    token: string,
    password: string,
): Promise<void> {
    const request = resetRequests().find(
        (item) => item.token === token,
    );

    if (!request) {
        throw new Error(
            "Liên kết không hợp lệ, đã dùng hoặc đã hết hạn. Vui lòng tạo yêu cầu mới.",
        );
    }

    if (password.length < 8) {
        throw new Error("Mật khẩu cần ít nhất 8 ký tự.");
    }

    if (
        !database.accounts.some(
            (item) => item.profile.id === request.userId,
        )
    ) {
        throw new Error("Tài khoản không còn tồn tại.");
    }

    const salt = randomToken();
    const passwordHash = await hashPassword(password, salt);

    if (!resetRequests().some((item) => item.token === token)) {
        throw new Error(
            "Liên kết đã được sử dụng. Vui lòng tạo yêu cầu mới.",
        );
    }

    commit({
        ...database,
        accounts: database.accounts.map((item) =>
            item.profile.id === request.userId
                ? { ...item, salt, passwordHash }
                : item,
        ),
    });

    sessionStorage.setItem(
        RESET_KEY,
        JSON.stringify(
            resetRequests().filter(
                (item) => item.userId !== request.userId,
            ),
        ),
    );

    if (snapshot.user?.id === request.userId) {
        logout();
    }
}

function changeWorkspace(
    change: (current: WorkspaceData) => WorkspaceData,
) {
    const user = snapshot.user;
    if (user === null) {
        throw new Error("Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.");
    }

    const id = user.id;
    const current = database.workspaces[id] ?? blankWorkspace();

    commit({
        ...database,
        workspaces: {
            ...database.workspaces,
            [id]: change(current),
        },
    });
}

function validDate(value: string): boolean {
    return (
        !value ||
        (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
            !Number.isNaN(Date.parse(value)))
    );
}

export function addProject(
    input: Omit<Project, "id" | "createdAt">,
): void {
    if (!input.name.trim()) {
        throw new Error("Vui lòng nhập tên dự án.");
    }

    if (!validDate(input.startDate) || !validDate(input.endDate)) {
        throw new Error("Ngày dự án chưa hợp lệ.");
    }

    if (
        input.startDate &&
        input.endDate &&
        input.endDate < input.startDate
    ) {
        throw new Error(
            "Ngày kết thúc phải từ ngày bắt đầu trở đi.",
        );
    }

    if (!/^#[\da-f]{6}$/i.test(input.color)) {
        throw new Error("Màu nhận diện chưa hợp lệ.");
    }

    const members = [
        ...new Set(
            input.members
                .map((member) => member.trim().toLowerCase())
                .filter(Boolean),
        ),
    ];

    if (
        members.some(
            (member) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member),
        )
    ) {
        throw new Error("Email thành viên chưa hợp lệ.");
    }

    const project: Project = {
        ...input,
        name: input.name.trim(),
        description: input.description.trim(),
        members,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
    };

    changeWorkspace((current) => ({
        ...current,
        projects: [...current.projects, project],
    }));
}

export function deleteProject(id: string): void {
    changeWorkspace((current) => ({
        ...current,
        projects: current.projects.filter((item) => item.id !== id),
        tasks: current.tasks.filter((item) => item.projectId !== id),
    }));
}

function validateTask(
    input: Omit<WorkTask, "id">,
    workspace: WorkspaceData,
) {
    if (!input.title.trim()) {
        throw new Error("Vui lòng nhập tên công việc.");
    }

    if (
        !workspace.projects.some(
            (item) => item.id === input.projectId,
        )
    ) {
        throw new Error("Vui lòng chọn một dự án hiện có.");
    }

    if (!["todo", "doing", "done"].includes(input.status)) {
        throw new Error("Trạng thái công việc chưa hợp lệ.");
    }

    if (!["low", "medium", "high"].includes(input.priority)) {
        throw new Error("Độ ưu tiên chưa hợp lệ.");
    }

    if (!validDate(input.dueDate)) {
        throw new Error("Hạn hoàn thành chưa hợp lệ.");
    }
}

export function addTask(input: Omit<WorkTask, "id">): void {
    changeWorkspace((current) => {
        validateTask(input, current);

        return {
            ...current,
            tasks: [
                ...current.tasks,
                {
                    ...input,
                    title: input.title.trim(),
                    description: input.description.trim(),
                    id: crypto.randomUUID(),
                },
            ],
        };
    });
}

export function updateTask(
    id: string,
    patch: Partial<Omit<WorkTask, "id">>,
): void {
    changeWorkspace((current) => {
        const existing = current.tasks.find(
            (item) => item.id === id,
        );

        if (!existing) {
            throw new Error("Công việc không còn tồn tại.");
        }

        const updated = { ...existing, ...patch };
        validateTask(updated, current);

        return {
            ...current,
            tasks: current.tasks.map((item) =>
                item.id === id
                    ? { ...updated, title: updated.title.trim() }
                    : item,
            ),
        };
    });
}

export function deleteTask(id: string): void {
    changeWorkspace((current) => ({
        ...current,
        tasks: current.tasks.filter((item) => item.id !== id),
    }));
}

export function dismissWelcome(): void {
    changeWorkspace((current) => ({
        ...current,
        welcomeDismissed: true,
    }));
}

// Di chuyển công việc và lưu thứ tự mới.
export function moveTask(
    id: string,
    status: WorkTask["status"],
    targetId: string | null = null,
    after = false,
): void {
    changeWorkspace((current) => {
        const task = current.tasks.find((item) => item.id === id);

        if (!task) {
            throw new Error("Công việc không còn tồn tại.");
        }

        if (!["todo", "doing", "done"].includes(status)) {
            throw new Error("Trạng thái chưa hợp lệ.");
        }

        if (targetId === id) return current;

        const rest = current.tasks.filter((item) => item.id !== id);

        let insertAt: number;

        if (targetId) {
            const index = rest.findIndex(
                (item) => item.id === targetId,
            );

            if (index === -1 || rest[index].status !== status) {
                throw new Error(
                    "Vị trí thả không còn hợp lệ. Vui lòng thử lại.",
                );
            }

            insertAt = index + (after ? 1 : 0);
        } else {
            let last = -1;

            rest.forEach((item, index) => {
                if (item.status === status) last = index;
            });

            insertAt = last === -1 ? rest.length : last + 1;
        }

        rest.splice(insertAt, 0, { ...task, status });

        return {
            ...current,
            tasks: rest,
        };
    });
}

export function renameProject(
    id: string,
    name: string,
): void {
    const nextName = name.trim();

    if (!nextName) {
        throw new Error("Vui lòng nhập tên dự án.");
    }

    currentAccount();

    const project = snapshot.projects.find(
        (item) => item.id === id,
    );

    if (!project) {
        throw new Error("Dự án không còn tồn tại.");
    }

    if (project.name === nextName) return;

    changeWorkspace((current) => ({
        ...current,
        projects: current.projects.map((item) =>
            item.id === id
                ? { ...item, name: nextName }
                : item,
        ),
    }));
}

export function getCurrentUser(): UserProfile | null {
    return snapshot.user;
}
