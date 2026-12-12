"use client";

import { useState, type FormEvent } from "react";

import type { AppLocale } from "@/i18n/routing";

const copy = {
  en: {
    email: "Staff email",
    password: "Password",
    submit: "Sign in",
    working: "Verifying…",
    error:
      "Sign-in could not be completed. Check the credentials or contact the accountable platform administrator.",
  },
  el: {
    email: "Email προσωπικού",
    password: "Κωδικός πρόσβασης",
    submit: "Σύνδεση",
    working: "Γίνεται επαλήθευση…",
    error:
      "Η σύνδεση δεν ολοκληρώθηκε. Ελέγξτε τα στοιχεία ή επικοινωνήστε με τον υπεύθυνο διαχειριστή της πλατφόρμας.",
  },
} as const;

export function StaffSignInForm({
  locale,
  returnTo,
}: {
  locale: AppLocale;
  returnTo: string;
}) {
  const labels = copy[locale];
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailed(false);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = form.get("email");
    const password = form.get("password");
    if (typeof email !== "string" || typeof password !== "string") {
      setFailed(true);
      setPending(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe: false,
        }),
      });
      if (!response.ok) {
        setFailed(true);
        return;
      }
      window.location.assign(returnTo);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="staff-sign-in__form" onSubmit={submit}>
      <label>
        <span>{labels.email}</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          maxLength={320}
          required
        />
      </label>
      <label>
        <span>{labels.password}</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={14}
          maxLength={128}
          required
        />
      </label>
      {failed ? (
        <p className="staff-sign-in__error" role="alert">
          {labels.error}
        </p>
      ) : null}
      <button
        className="button button--primary"
        disabled={pending}
        type="submit"
      >
        {pending ? labels.working : labels.submit}
      </button>
    </form>
  );
}
