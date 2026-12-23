import type { Ref, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {
  /** Also used as the field name unless `name` is given. */
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** The textarea itself, for moving focus to it. */
  ref?: Ref<HTMLTextAreaElement>;
}

/**
 * A labelled box for longer text: Field's look, several lines tall. The
 * label is always visible, above the box. It grows downwards only, so it
 * can never push the page sideways.
 */
export function TextArea({ id, label, hint, error, className, name, rows = 5, ref, ...rest }: TextAreaProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        name={name ?? id}
        rows={rows}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className={cn(
          "block min-h-28 w-full resize-y rounded-md border bg-paper px-3 py-2.5 text-base text-ink",
          "transition-[border-color] duration-(--dur-fast) ease-zox placeholder:text-ink-3",
          error ? "border-danger" : "border-line hover:border-track",
        )}
        {...rest}
      />
      {hint ? (
        <p id={hintId} className="text-sm text-ink-2">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
