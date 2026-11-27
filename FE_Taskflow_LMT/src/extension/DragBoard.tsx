import { useState } from "react";
import type { ReactNode } from "react";

import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    closestCorners,
    pointerWithin,
    useDndContext,
    useDroppable,
    useSensor,
    useSensors,
} from "@dnd-kit/core";

import type {
    CollisionDetection,
    DragEndEvent,
} from "@dnd-kit/core";

import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";
import { ClipboardList, GripVertical } from "lucide-react";

import { moveTask } from "./store";
import type { WorkTask } from "./store";

const columns: {
    status: WorkTask["status"];
    title: string;
}[] = [
        { status: "todo", title: "Cần làm" },
        { status: "doing", title: "Đang làm" },
        { status: "done", title: "Hoàn thành" },
    ];

// Thả ra ngoài các cột sẽ hủy thao tác.
const detectCollision: CollisionDetection = (args) => {
    if (!args.pointerCoordinates) {
        return closestCorners(args);
    }

    const hits = pointerWithin(args);

    const taskHits = hits.filter((hit) =>
        args.droppableContainers.some(
            (container) =>
                container.id === hit.id &&
                container.data.current?.type === "task",
        ),
    );

    return taskHits.length ? taskHits : hits;
};

/* Thẻ có tay nắm kéo riêng */

function SortableTask({
    task,
    children,
}: {
    task: WorkTask;
    children: ReactNode;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: task.id,
        data: {
            type: "task",
            status: task.status,
        },
    });

    // Các nút thao tác và ô nhập vẫn hoạt động bình thường.
    // Tiêu đề thẻ vừa bấm để sửa, vừa giữ kéo được.
    function isControl(target: EventTarget | null) {
        return (
            target instanceof Element &&
            Boolean(
                target.closest(
                    "input, select, textarea, a, " +
                    "button:not(.tf2-task-title), " +
                    "[contenteditable='true'], [data-no-dnd]",
                ),
            )
        );
    }

    return (
        <div
            ref={(node) => {
                setNodeRef(node);
                setActivatorNodeRef(node);
            }}
            className={`tf2-drag-item ${isDragging ? "is-dragging" : ""
                }`}
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
            }}
            {...attributes}
            role="group"
            aria-pressed={undefined}
            aria-label={`Kéo công việc ${task.title}`}
            aria-roledescription="công việc có thể kéo"
            onMouseDown={(event) => {
                if (!isControl(event.target)) {
                    listeners?.onMouseDown?.(event);
                }
            }}
            onTouchStart={(event) => {
                if (!isControl(event.target)) {
                    listeners?.onTouchStart?.(event);
                }
            }}
            onKeyDown={(event) => {
                if (event.target === event.currentTarget) {
                    listeners?.onKeyDown?.(event);
                }
            }}
        >
            {children}
        </div>
    );
}

/* Cột nhận công việc được thả vào */

function DropColumn({
    status,
    title,
    tasks,
    renderTask,
    onAddTask,
    query,
}: {
    status: WorkTask["status"];
    title: string;
    tasks: WorkTask[];
    renderTask: (task: WorkTask) => ReactNode;
    onAddTask: () => void;
    query: string;
}) {
    const { setNodeRef, isOver } = useDroppable({
        id: `column:${status}`,
        data: {
            type: "column",
            status,
        },
    });

    const { over } = useDndContext();

    const highlighted =
        isOver || over?.data.current?.status === status;

    return (
        <section
            ref={setNodeRef}
            className={`tf2-column ${status} ${highlighted ? "is-drop-target" : ""
                }`}
            aria-label={title}
        >
            <h2>
                {title}
                <span>{tasks.length}</span>
            </h2>

            <SortableContext
                id={status}
                items={tasks.map((task) => task.id)}
                strategy={verticalListSortingStrategy}
            >
                {tasks.map((task) => (
                    <SortableTask key={task.id} task={task}>
                        {renderTask(task)}
                    </SortableTask>
                ))}
            </SortableContext>

            {!tasks.length && (
                <div className="tf2-column-empty">
                    <ClipboardList size={34} />

                    <p>
                        {query
                            ? "Không có kết quả phù hợp"
                            : "Kéo công việc vào đây"}
                    </p>

                    {status === "todo" && (
                        <button
                            type="button"
                            className="tf2-text-button"
                            onClick={onAddTask}
                        >
                            + Thêm công việc
                        </button>
                    )}
                </div>
            )}
        </section>
    );
}

/* Board kéo thả */

export default function DragBoard({
    tasks,
    renderTask,
    onAddTask,
    onError,
    query = "",
}: {
    tasks: WorkTask[];
    renderTask: (task: WorkTask) => ReactNode;
    onAddTask: () => void;
    onError: (message: string) => void;
    query?: string;
}) {
    const [activeId, setActiveId] = useState<string | null>(null);

    const activeTask = tasks.find(
        (task) => task.id === activeId,
    );

    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),

        useSensor(TouchSensor, {
            activationConstraint: {
                delay: 180,
                tolerance: 8,
            },
        }),

        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    function handleDragEnd({
        active,
        over,
    }: DragEndEvent) {
        setActiveId(null);

        if (!over || active.id === over.id) return;

        const task = tasks.find(
            (item) => item.id === active.id,
        );

        if (!task) return;

        const status = over.data.current?.status as
            | WorkTask["status"]
            | undefined;

        if (
            !status ||
            !columns.some((column) => column.status === status)
        ) {
            return;
        }

        const target = tasks.find(
            (item) => item.id === over.id,
        );

        let after = false;

        if (target) {
            if (task.status === target.status) {
                // Đổi thứ tự trong cùng một cột.
                after =
                    tasks.findIndex((item) => item.id === task.id) <
                    tasks.findIndex((item) => item.id === target.id);
            } else {
                // Chọn vị trí trước/sau khi chuyển sang cột khác.
                const rect = active.rect.current.translated;

                after = Boolean(
                    rect &&
                    rect.top + rect.height / 2 >
                    over.rect.top + over.rect.height / 2,
                );
            }
        }

        try {
            moveTask(
                task.id,
                status,
                target?.id ?? null,
                after,
            );
        } catch (error) {
            onError(
                error instanceof Error
                    ? error.message
                    : "Chưa thể di chuyển công việc.",
            );
        }
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={detectCollision}
            onDragStart={({ active }) =>
                setActiveId(String(active.id))
            }
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActiveId(null)}
        >
            <p className="tf2-drag-help">
                Kéo trực tiếp trên thẻ để di chuyển.
                Trên điện thoại, giữ thẻ một nhịp rồi kéo.
            </p>

            <div className="tf2-board">
                {columns.map((column) => (
                    <DropColumn
                        key={column.status}
                        {...column}
                        tasks={tasks.filter(
                            (task) => task.status === column.status,
                        )}
                        renderTask={renderTask}
                        onAddTask={onAddTask}
                        query={query}
                    />
                ))}
            </div>

            <DragOverlay dropAnimation={null}>
                {activeTask ? (
                    <div
                        className="tf2-drag-preview"
                        aria-hidden="true"
                    >
                        <GripVertical size={18} />
                        <strong>{activeTask.title}</strong>
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    );
}