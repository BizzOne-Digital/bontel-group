"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import {
  adminLoginAction,
  forgotPasswordAction,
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

/** Admin team login. Customers check out as guests and have no accounts. */
export function LoginForm({ next }: { next?: string }) {
  return (
    <FormShell
      action={adminLoginAction}
      submit="Log In"
      footer={
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="text-brand hover:underline">Forgot password?</Link>
        </p>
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

export function ForgotForm() {
  return (
    <FormShell action={forgotPasswordAction} submit="Send Reset Link" footer={<p className="text-center text-sm"><Link href="/admin/login" className="text-brand hover:underline">Back to admin login</Link></p>}>
      {(e) => <Input name="email" label="Email" type="email" autoComplete="email" errors={e.email} />}
    </FormShell>
  );
}

export function ResetForm({ token }: { token: string }) {
  return (
    <FormShell
      action={resetPasswordAction}
      submit="Update Password"
      footer={<p className="text-center text-sm"><Link href="/admin/login" className="text-brand hover:underline">Back to admin login</Link></p>}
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
