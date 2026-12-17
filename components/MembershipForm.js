"use client";

import { useState } from "react";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";
const labelClass = "block text-sm font-medium text-foreground";

export default function MembershipForm({ types, terms, privacyHref = null }) {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [errorMessage, setErrorMessage] = useState("");
  const [reference, setReference] = useState("");
  const [type, setType] = useState(types[0].value);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("loading");

    const form = e.target;
    const values = new FormData(form);
    const payload = { ...Object.fromEntries(values), consent: values.get("consent") === "on" };

    try {
      const res = await fetch("/api/membership-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMessage(result.error || "");
        setStatus("error");
        return;
      }

      setReference(result.reference || "");
      setStatus("success");
    } catch {
      setErrorMessage("");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div role="status" className="mt-10 rounded-lg border border-border bg-surface p-6 text-center">
        <p className="font-semibold text-foreground">Thanks, your application has been sent.</p>
        {reference && (
          <p className="mt-1 text-sm text-muted">
            Your reference is <strong className="text-foreground">{reference}</strong>.
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="join-type" className={labelClass}>
            Registration Type
          </label>
          <select
            id="join-type"
            name="registrationType"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={fieldClass}
          >
            {types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="join-company" className={labelClass}>
            Company Name
          </label>
          <input
            id="join-company"
            name="company"
            maxLength={255}
            required={type === "business"}
            autoComplete="organization"
            placeholder="(If registering as a business)"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="join-name" className={labelClass}>
            Name
          </label>
          <input
            id="join-name"
            name="name"
            maxLength={255}
            required
            autoComplete="name"
            placeholder="Full Name"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="join-phone" className={labelClass}>
            Telephone
          </label>
          <input
            id="join-phone"
            type="tel"
            name="phone"
            maxLength={50}
            required
            autoComplete="tel"
            placeholder="Telephone"
            className={fieldClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="join-email" className={labelClass}>
          Email
        </label>
        <input
          id="join-email"
          type="email"
          name="email"
          maxLength={255}
          required
          autoComplete="email"
          placeholder="example@email.com"
          className={fieldClass}
        />
      </div>

      {/* Honeypot for bots: off screen, skipped by keyboard and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div>
        <label className="flex items-start gap-2 text-sm font-semibold text-foreground">
          <input type="checkbox" name="consent" required className="mt-1 accent-[var(--primary)]" />
          <span>
            Please check the box to accept the terms below and those found in our website{" "}
            {privacyHref ? (
              <a href={privacyHref} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                privacy policy
              </a>
            ) : (
              "privacy policy"
            )}
            .
          </span>
        </label>
        <p className="mt-2 whitespace-pre-line text-sm text-muted">{terms}</p>
      </div>

      {status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {errorMessage || "Something went wrong. Please try again."}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
      >
        {status === "loading" ? "Sending..." : "Submit Application"}
      </button>
    </form>
  );
}
