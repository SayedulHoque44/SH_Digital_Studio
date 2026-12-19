"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

/*
 * Text that turns into an input on double-click (or Enter / F2 when focused).
 * Enter or leaving the field saves; Escape cancels. Empty values show a hint
 * that is left out of the printed receipt.
 */
export function EditableText({
  value,
  onChange,
  label,
  placeholder,
  className,
  inputClassName,
  align = "left",
  multiline = false,
  display,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  align?: "left" | "right";
  multiline?: boolean;
  // Optional formatted text shown instead of the raw value (e.g. money)
  display?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancelled = useRef(false);

  const start = () => {
    cancelled.current = false;
    setDraft(value);
    setEditing(true);
  };

  const finish = () => {
    if (!cancelled.current && draft !== value) onChange(draft.trim());
    setEditing(false);
  };

  if (editing) {
    const inputClass = cn(
      "w-full min-w-[4ch] rounded-[4px] bg-paper-50 px-1 -mx-1 font-[inherit] text-inherit outline-2 outline-ink-900",
      align === "right" && "text-right",
      inputClassName,
    );
    const shared = {
      autoFocus: true,
      value: draft,
      "aria-label": label,
      placeholder,
      onFocus: (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => event.currentTarget.select(),
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(event.target.value),
      onBlur: finish,
      onKeyDown: (event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (event.key === "Escape") {
          cancelled.current = true;
          event.currentTarget.blur();
        } else if (event.key === "Enter" && !(multiline && event.shiftKey)) {
          event.preventDefault();
          event.currentTarget.blur();
        }
      },
    };
    return multiline ? (
      <textarea rows={3} {...shared} className={cn(inputClass, "resize-y")} />
    ) : (
      <input type="text" {...shared} className={inputClass} size={Math.max(draft.length, 4)} />
    );
  }

  const empty = !value;
  return (
    <span
      role="button"
      tabIndex={0}
      title="Double-click to edit"
      aria-label={`${label}: ${value || "empty"}. Press Enter to edit`}
      onDoubleClick={start}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === "F2") {
          event.preventDefault();
          start();
        }
      }}
      className={cn(
        "-mx-1 cursor-text rounded-[4px] px-1 transition-colors hover:bg-paper-200/70 focus-visible:outline-2 focus-visible:outline-ink-900",
        multiline && "whitespace-pre-line",
        className,
      )}
    >
      {empty ? (
        <span data-print-hide className="italic text-ink-300">
          {placeholder || label}
        </span>
      ) : (
        display ?? value
      )}
    </span>
  );
}

// Number variant: keeps the old value when the input isn't a valid number
export function EditableNumber({
  value,
  onChange,
  min = 0,
  ...props
}: Omit<React.ComponentProps<typeof EditableText>, "value" | "onChange"> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
}) {
  return (
    <EditableText
      {...props}
      value={String(value)}
      onChange={(text) => {
        const parsed = Number(text.replace(/[^0-9.\-]/g, ""));
        if (text !== "" && Number.isFinite(parsed) && parsed >= min) onChange(parsed);
      }}
    />
  );
}
