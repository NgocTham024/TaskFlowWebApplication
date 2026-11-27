import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import {
    BarChart3,
    BookOpen,
    Check,
    ChevronDown,
    Grid2X2,
    PlaySquare,
} from "lucide-react";

const options = [
    {
        value: "Tất cả loại",
        icon: Grid2X2,
        color: "blue",
    },
    {
        value: "Hướng dẫn",
        icon: BookOpen,
        color: "green",
    },
    {
        value: "Video",
        icon: PlaySquare,
        color: "red",
    },
    {
        value: "Case study",
        icon: BarChart3,
        color: "cyan",
    },
];

export default function ResourceTypeDropdown({
    value,
    onChange,
}: {
    value: string;
    onChange: (value: string) => void;
}) {
    const [open, setOpen] = useState(false);

    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const focusIndex = useRef(0);
    const menuId = useId();

    const selectedIndex = Math.max(
        0,
        options.findIndex((option) => option.value === value),
    );

    const selected = options[selectedIndex];
    const SelectedIcon = selected.icon;

    function showMenu(index: number) {
        focusIndex.current = index;
        setOpen(true);
    }

    function closeMenu() {
        setOpen(false);
        triggerRef.current?.focus();
    }

    useEffect(() => {
        if (!open) return;

        const buttons =
            rootRef.current?.querySelectorAll<HTMLButtonElement>(
                '[role="menuitemradio"]',
            );

        buttons?.[focusIndex.current]?.focus();

        function handleOutside(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !rootRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        }

        document.addEventListener("pointerdown", handleOutside);

        return () => {
            document.removeEventListener("pointerdown", handleOutside);
        };
    }, [open]);

    function handleMenuKeys(
        event: KeyboardEvent<HTMLDivElement>,
    ) {
        if (event.key === "Escape") {
            event.preventDefault();
            closeMenu();
            return;
        }

        const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="menuitemradio"]',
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
        } else if (event.key.length === 1 && event.key !== " ") {
            next = options.findIndex((option) =>
                option.value
                    .toLocaleLowerCase("vi")
                    .startsWith(event.key.toLocaleLowerCase("vi")),
            );

            if (next === -1) return;
        } else {
            return;
        }

        event.preventDefault();
        buttons[next]?.focus();
    }

    return (
        <div
            ref={rootRef}
            className={`resource-type-dropdown ${open ? "is-open" : ""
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
                className="resource-type-trigger"
                aria-label={`Loại tài nguyên: ${selected.value}`}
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
                                : options.length - 1,
                        );
                    }
                }}
            >
                <SelectedIcon
                    size={17}
                    className={`resource-type-icon ${selected.color}`}
                    aria-hidden="true"
                />

                <span>{selected.value}</span>

                <ChevronDown
                    size={17}
                    className="resource-type-chevron"
                    aria-hidden="true"
                />
            </button>

            {open && (
                <div
                    id={menuId}
                    role="menu"
                    aria-label="Loại tài nguyên"
                    className="resource-type-menu"
                    onKeyDown={handleMenuKeys}
                >
                    <p
                        className="resource-type-caption"
                        aria-hidden="true"
                    >
                        LOẠI TÀI NGUYÊN
                    </p>

                    {options.map(
                        ({ value: optionValue, icon: Icon, color }) => (
                            <button
                                key={optionValue}
                                type="button"
                                role="menuitemradio"
                                tabIndex={-1}
                                aria-checked={value === optionValue}
                                className="resource-type-option"
                                onClick={() => {
                                    onChange(optionValue);
                                    closeMenu();
                                }}
                            >
                                <span
                                    className={`resource-type-option-icon ${color}`}
                                >
                                    <Icon size={18} aria-hidden="true" />
                                </span>

                                <span>{optionValue}</span>

                                {value === optionValue && (
                                    <Check
                                        size={17}
                                        className="resource-type-check"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        ),
                    )}
                </div>
            )}
        </div>
    );
}