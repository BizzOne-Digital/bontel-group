"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import {
  adminLoginAction,
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
} from "@/lib/auth/actions";
import type { ActionResult } from "@/types";

type Action = (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;

function FormShell({
  action,
  submit,
  children,
  footer,
}: {
  action: Action;
  submit: string;
  children: (errs: Record<string, string[]>) => React.ReactNode;
  footer?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(action, null);
  const errs = state && !state.ok ? state.fieldErrors ?? {} : {};
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {children(errs)}
      {state && !state.ok && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">{state.error}</p>
      )}
      {state?.ok && state.message && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-success">{state.message}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} {submit}
      </button>
      {footer}
    </form>
  );
}

export function Input({
  name,
  label,
  type = "text",
  errors,
  autoComplete,
  defaultValue,
}: {
  name: string;
  label: string;
  type?: string;
  errors?: string[];
  autoComplete?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="input"
        aria-invalid={Boolean(errors)}
        aria-describedby={errors ? `${name}-err` : undefined}
      />
      {errors && <p id={`${name}-err`} className="mt-1 text-sm text-danger">{errors[0]}</p>}
    </div>
  );
}

export function LoginForm({ next, admin = false }: { next?: string; admin?: boolean }) {
  return (
    <FormShell
      action={admin ? adminLoginAction : loginAction}
      submit="Log In"
      footer={
        !admin && (
          <div className="flex justify-between text-sm">
            <Link href="/forgot-password" className="text-brand hover:underline">Forgot password?</Link>
            <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand hover:underline">Create account</Link>
          </div>
        )
      }
    >
      {(e) => (
        <>
          <input type="hidden" name="next" value={next ?? ""} />
          <Input name="email" label="Email" type="email" autoComplete="email" errors={e.email} />
          <Input name="password" label="Password" type="password" autoComplete="current-password" errors={e.password} />
        </>
      )}
    </FormShell>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  return (
    <FormShell
      action={registerAction}
      submit="Create Account"
      footer={
        <p className="text-center text-sm text-muted">
          Already have an account? <Link href="/login" className="font-semibold text-brand hover:underline">Log in</Link>
        </p>
      }
    >
      {(e) => (
        <>
          <input type="hidden" name="next" value={next ?? ""} />
          <Input name="name" label="Full name" autoComplete="name" errors={e.name} />
          <Input name="email" label="Email" type="email" autoComplete="email" errors={e.email} />
          <Input name="password" label="Password (10+ characters, letters and numbers)" type="password" autoComplete="new-password" errors={e.password} />
        </>
      )}
    </FormShell>
  );
}

export function ForgotForm() {
  return (
    <FormShell action={forgotPasswordAction} submit="Send Reset Link">
      {(e) => <Input name="email" label="Email" type="email" autoComplete="email" errors={e.email} />}
    </FormShell>
  );
}

export function ResetForm({ token }: { token: string }) {
  return (
    <FormShell
      action={resetPasswordAction}
      submit="Update Password"
      footer={<p className="text-center text-sm"><Link href="/login" className="text-brand hover:underline">Back to login</Link></p>}
    >
      {(e) => (
        <>
          <input type="hidden" name="token" value={token} />
          <Input name="password" label="New password" type="password" autoComplete="new-password" errors={e.password} />
        </>
      )}
    </FormShell>
  );
}
