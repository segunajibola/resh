import { cn } from "@/lib/utils";

type Props = React.ComponentProps<"input"> & {
  label: string;
  name: string;
  error?: string;
  hint?: React.ReactNode;
};

export const inputClass =
  "h-12 w-full border border-sand bg-ivory px-3.5 text-sm text-charcoal outline-none transition-colors placeholder:text-taupe-deep/60 focus:border-charcoal aria-invalid:border-danger disabled:opacity-60";

/** Labelled input with inline error + hint, wired up for screen readers. */
export function FormField({ label, name, error, hint, className, id, ...props }: Props) {
  const inputId = id ?? `f-${name}`;
  const describedBy = [error && `${inputId}-error`, hint && `${inputId}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-xs font-medium tracking-wide">
        {label}
      </label>
      <input id={inputId} name={name} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={inputClass} {...props} />
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-xs text-taupe-deep">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
