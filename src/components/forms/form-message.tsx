import { CircleAlert, CircleCheck } from "lucide-react";
import type { FormState } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";

/** Form-level success / error banner. Announced to screen readers. */
export function FormMessage({ state, className }: { state: FormState; className?: string }) {
  if (!state.message || state.status === "idle") return null;
  const ok = state.status === "success";
  const Icon = ok ? CircleCheck : CircleAlert;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={cn("flex gap-3 px-4 py-3 text-sm", ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger", className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      <p>{state.message}</p>
    </div>
  );
}
