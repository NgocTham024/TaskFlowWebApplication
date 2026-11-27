import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import {
    Check,
    ChevronDown,
    Folders,
    LayoutDashboard,
    Plus,
} from "lucide-react";

import type { Project } from "../extension/store";
import "./ProjectDropdown.css";

export default function ProjectDropdown({
    value,
    projects,
    onChange,
    onCreate,
}: {
    value: string;
    projects: Project[];
    onChange: (value: string) => void;
    onCreate?: () => void;
}) {
    const [open, setOpen] = useState(false);

    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const focusIndex = useRef(0);
    const menuId = useId();

    const selected = projects.find(
        (project) => project.id === value,
    );

    const selectedIndex = selected
        ? projects.findIndex(
            (project) => project.id === selected.id,
        ) + 1
        : 0;

    const label =
        selected?.name ??
        (projects.length ? "Tất cả dự án" : "Chưa có dự án");

    const color = selected?.color ?? "#2563eb";

    function showMenu(index: number) {
        focusIndex.current = index;
        setOpen(true);
    }

    function closeMenu() {
        setOpen(false);
        triggerRef.current?.focus();
    }

    function choose(id: string) {
        onChange(id);
        closeMenu();
    }

    useEffect(() => {
        if (!open) return;

        const buttons =
            rootRef.current?.querySelectorAll<HTMLButtonElement>(
                '[role="menuitemradio"], [role="menuitem"]',
            );

        if (buttons?.length) {
            buttons[
                Math.min(focusIndex.current, buttons.length - 1)
            ]?.focus();
        }

        function outside(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !rootRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        }

        document.addEventListener("pointerdown", outside);

        return () => {
            document.removeEventListener("pointerdown", outside);
        };
    }, [open]);

    function handleKeys(
        event: KeyboardEvent<HTMLDivElement>,
    ) {
        if (event.key === "Escape") {
            event.preventDefault();
            closeMenu();
            return;
        }

        const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="menuitemradio"], [role="menuitem"]',
            ),
        );

        const current = buttons.findIndex(
            (button) => button === document.activeElement,
        );

        let next = current;

        if (event.key === "ArrowDown") {
            next = (current + 1) % buttons.length;
        } else if (event.key === "ArrowUp") {
            next = (current - 1 + buttons.length) % buttons.length;
        } else if (event.key === "Home") {
            next = 0;
        } else if (event.key === "End") {
            next = buttons.length - 1;
        } else {
            return;
        }

        event.preventDefault();
        buttons[next]?.focus();
        buttons[next]?.scrollIntoView({ block: "nearest" });
    }

    return (
        <div
            ref={rootRef}
            className={`tf2-project-picker${open ? " is-open" : ""
                }`}
            onBlurCapture={(event) => {
                if (
                    !(event.relatedTarget instanceof Node) ||
                    !event.currentTarget.contains(event.relatedTarget)
                ) {
                    setOpen(false);
                }
            }}
        >
            <button
                ref={triggerRef}
                type="button"
                className="tf2-project-trigger"
                aria-label={`Chọn dự án: ${label}`}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={() =>
                    open ? setOpen(false) : showMenu(selectedIndex)
                }
                onKeyDown={(event) => {
                    if (
                        event.key === "ArrowDown" ||
                        event.key === "ArrowUp"
                    ) {
                        event.preventDefault();

                        showMenu(
                            event.key === "ArrowDown"
                                ? 0
                                : projects.length + (onCreate ? 1 : 0),
                        );
                    }
                }}
            >
                <span
                    className="tf2-project-trigger-icon"
                    style={{
                        color,
                        background: `${color}12`,
                    }}
                >
                    {selected ? (
                        <Folders size={18} aria-hidden="true" />
                    ) : (
                        <LayoutDashboard size={18} aria-hidden="true" />
                    )}
                </span>

                <span className="tf2-project-trigger-label">
                    <strong title={label}>{label}</strong>
                    <small>{projects.length} dự án</small>
                </span>

                <ChevronDown
                    size={16}
                    className="tf2-project-chevron"
                    aria-hidden="true"
                />
            </button>

            {open && (
                <div
                    id={menuId}
                    role="menu"
                    aria-label="Chọn dự án"
                    className="tf2-project-menu"
                    onKeyDown={handleKeys}
                >
                    <div
                        className="tf2-project-menu-header"
                        aria-hidden="true"
                    >
                        <span>DỰ ÁN CỦA BẠN</span>
                        <small>{projects.length}</small>
                    </div>

                    <div
                        className="tf2-project-options"
                        role="presentation"
                    >
                        <button
                            type="button"
                            role="menuitemradio"
                            tabIndex={-1}
                            aria-checked={!selected}
                            className="tf2-project-option"
                            onClick={() => choose("all")}
                        >
                            <span
                                className="tf2-project-option-icon"
                                style={{
                                    color: "#2563eb",
                                    background: "#edf3ff",
                                }}
                            >
                                <LayoutDashboard
                                    size={18}
                                    aria-hidden="true"
                                />
                            </span>

                            <span className="tf2-project-option-name">
                                Tất cả dự án
                            </span>

                            {!selected && (
                                <Check
                                    size={17}
                                    className="tf2-project-option-check"
                                    aria-hidden="true"
                                />
                            )}
                        </button>

                        {projects.map((project) => (
                            <button
                                key={project.id}
                                type="button"
                                role="menuitemradio"
                                tabIndex={-1}
                                aria-checked={value === project.id}
                                className="tf2-project-option"
                                onClick={() => choose(project.id)}
                                title={project.name}
                            >
                                <span
                                    className="tf2-project-option-icon"
                                    style={{
                                        color: project.color,
                                        background: `${project.color}14`,
                                    }}
                                >
                                    <Folders size={18} aria-hidden="true" />
                                </span>

                                <span className="tf2-project-option-name">
                                    {project.name}
                                </span>

                                {value === project.id && (
                                    <Check
                                        size={17}
                                        className="tf2-project-option-check"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        ))}

                        {!projects.length && (
                            <p className="tf2-project-empty">
                                Bạn chưa có dự án nào. Tạo dự án đầu tiên
                                để bắt đầu.
                            </p>
                        )}
                    </div>

                    {onCreate && (
                        <button
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            className="tf2-project-create"
                            onClick={() => {
                                closeMenu();
                                onCreate();
                            }}
                        >
                            <Plus size={17} aria-hidden="true" />
                            Tạo dự án mới
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}