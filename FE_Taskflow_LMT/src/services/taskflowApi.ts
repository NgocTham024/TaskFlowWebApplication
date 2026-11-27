import { apiRequest } from "./apiClient";

export interface WorkspaceResponse {
    workspaceId: number;
    name: string;
    description: string | null;
    myRole: string | null;
    isOwner: boolean;
}

export interface BoardResponse {
    boardId: number;
    workspaceId: number;
    name: string;
    description: string | null;
}

export interface ColumnResponse {
    columnId: number;
    boardId: number;
    name: string;
    position: number;
}

export interface TaskListResponse {
    id: number;
    columnId: number;
    name: string;
    position: number;
}

export interface TaskResponse {
    id: number;
    listId: number;
    listName: string;
    title: string;
    description: string | null;
    statusId: number;
    statusName: string;
    priorityId: number;
    priorityName: string;
    startDate: string | null;
    dueDate: string | null;
    position: number;
}

export interface TaskPageResponse {
    page: number;
    pageSize: number;
    totalCount: number;
    items: TaskResponse[];
}

export interface CreateTaskRequest {
    title: string;
    description?: string;
    priorityId: number;
    taskTypeId: number;
    startDate?: string | null;
    dueDate?: string | null;
}

export async function getWorkspaces() {
    return apiRequest<WorkspaceResponse[]>("/workspaces");
}

export async function createWorkspace(
    name: string,
    description: string
) {
    return apiRequest<WorkspaceResponse>("/workspaces", {
        method: "POST",
        body: JSON.stringify({
            name,
            description,
        }),
    });
}

export async function getBoards(workspaceId: number) {
    return apiRequest<BoardResponse[]>(
        `/workspaces/${workspaceId}/boards`
    );
}

export async function getColumns(boardId: number) {
    return apiRequest<ColumnResponse[]>(
        `/boards/${boardId}/columns`
    );
}

export async function getLists(columnId: number) {
    return apiRequest<TaskListResponse[]>(
        `/tasks/columns/${columnId}/lists`
    );
}

export async function getTasks(
    workspaceId: number,
    search: string = ""
) {
    const query = new URLSearchParams();

    query.set("page", "1");
    query.set("pageSize", "100");

    if (search.trim()) {
        query.set("search", search.trim());
    }

    return apiRequest<TaskPageResponse>(
        `/workspaces/${workspaceId}/tasks?${query.toString()}`
    );
}

export async function createTask(
    listId: number,
    data: CreateTaskRequest
) {
    return apiRequest<TaskResponse>(
        `/tasks/lists/${listId}`,
        {
            method: "POST",
            body: JSON.stringify(data),
        }
    );
}

export async function updateTask(
    taskId: number,
    title: string,
    description: string
) {
    return apiRequest<void>(`/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify({
            title,
            description,
        }),
    });
}

export async function deleteTask(taskId: number) {
    return apiRequest<void>(`/tasks/${taskId}`, {
        method: "DELETE",
    });
}

export async function updateTaskStatus(
    taskId: number,
    statusId: number
) {
    return apiRequest<void>(`/tasks/${taskId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
            statusId,
        }),
    });
}

export async function moveTaskToColumn(
    taskId: number,
    targetColumnId: number
) {
    return apiRequest<void>(`/tasks/${taskId}/move-column`, {
        method: "PATCH",
        body: JSON.stringify({
            targetColumnId,
        }),
    });
}