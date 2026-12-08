"use client";

import { useActionState, useEffect, useRef } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitContact } from "./actions";
import type { ActionResult } from "@/types";

export function ContactForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(submitContact, null);
  const startedRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (startedRef.current) startedRef.current.value = String(Date.now());
  }, []);
  const errs = state && !state.ok ? state.fieldErrors ?? {} : {};

  if (state?.ok) {
    return (
      <div className="card flex flex-col items-center p-10 text-center" role="status">
        <CheckCircle2 className="h-12 w-12 text-success" />
        <h2 className="mt-4 text-2xl font-extrabold">Message sent</h2>
        <p className="mt-2 text-muted">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="card grid gap-5 p-6 sm:grid-cols-2 sm:p-8" noValidate>
      <Field name="name" label="Full name" required errors={errs.name} autoComplete="name" />
      <Field name="email" label="Email" type="email" required errors={errs.email} autoComplete="email" />
      <Field name="phone" label="Phone number" type="tel" errors={errs.phone} autoComplete="tel" />
      <Field name="subject" label="Subject" required errors={errs.subject} />
      <div className="sm:col-span-2">
        <Field name="partNumber" label="Product or part number (optional)" errors={errs.partNumber} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="message" className="label">
          Message <span className="text-danger">*</span>
        </label>
        <textarea id="message" name="message" rows={6} required className="input py-3" aria-invalid={Boolean(errs.message)} aria-describedby={errs.message ? "message-err" : undefined} />
        {errs.message && <p id="message-err" className="mt-1 text-sm text-danger">{errs.message[0]}</p>}
      </div>
      {/* Honeypot — hidden from people, tempting to bots */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <input ref={startedRef} type="hidden" name="startedAt" defaultValue="0" />
      {state && !state.ok && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger sm:col-span-2">{state.error}</p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary w-full px-8 sm:w-auto">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {pending ? "Sending…" : "Send Message"}
        </button>
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
  errors,
  autoComplete,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  errors?: string[];
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="input"
        aria-invalid={Boolean(errors)}
        aria-describedby={errors ? `${name}-err` : undefined}
      />
      {errors && <p id={`${name}-err`} className="mt-1 text-sm text-danger">{errors[0]}</p>}
    </div>
  );
}
