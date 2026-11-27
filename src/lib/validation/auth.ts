import { z } from "zod";

export const email = z
  .email("Please enter a valid email address.")
  .max(254)
  .transform((e) => e.trim().toLowerCase());

export const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .refine((p) => /[A-Za-z]/.test(p) && /[0-9]/.test(p), "Include at least one letter and one number.");

export const fullName = z.string().trim().min(2, "Please enter your name.").max(120);

export const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, "Please enter a valid phone number.");

export const signUpSchema = z.object({ fullName, email, password });
export const signInSchema = z.object({ email, password: z.string().min(1, "Please enter your password.").max(72) });
export const resetRequestSchema = z.object({ email });
export const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match.", path: ["confirm"] });

/** Shape returned by form Server Actions to useActionState. */
export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  /**
   * What the user typed, echoed back on error. React 19 resets forms after an
   * action runs; feeding these into defaultValue keeps the fields filled in.
   */
  values?: Record<string, string>;
};

const SECRET_FIELDS = new Set(["password", "confirm", "website"]);

/** Submitted text values, minus passwords/honeypots — safe to send back to the browser. */
export function formValues(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string" && !SECRET_FIELDS.has(k) && !k.startsWith("$")) out[k] = v.slice(0, 2000);
  }
  return out;
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
