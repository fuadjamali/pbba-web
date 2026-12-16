"use client";

import { useState } from "react";

export default function EnquiryForm({ businessName, privacyHref = null }) {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error

  const [errorMessage, setErrorMessage] = useState("");
  const [reference, setReference] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("loading");

    const form = e.target;
    const values = new FormData(form);
    const payload = { ...Object.fromEntries(values), consent: values.get("consent") === "on" };

    try {
      const res = await fetch("/api/enquiries", {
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
      form.reset();
    } catch {
      setErrorMessage("");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="mt-10 rounded-lg border border-border bg-surface p-6 text-center">
        <p className="font-semibold text-foreground">Thanks — your enquiry has been sent.</p>
        <p className="mt-1 text-sm text-muted">We&apos;ll get back to you soon.</p>
        {reference && (
          <p className="mt-1 text-sm text-muted">
            Your reference is <strong className="text-foreground">{reference}</strong>.
          </p>
        )}
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 text-sm font-medium text-accent underline"
        >
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-foreground">Name</label>
          <input
            type="text"
            name="name"
            required
            placeholder="Your name"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground">Phone</label>
          <input
            type="tel"
            name="phone"
            placeholder="Optional"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Company or organisation</label>
        <input
          type="text"
          name="company"
          maxLength={255}
          autoComplete="organization"
          placeholder="Optional"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Email</label>
        <input
          type="email"
          name="email"
          required
          placeholder="you@example.com"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Message</label>
        <textarea
          name="message"
          rows={4}
          required
          placeholder="Tell us what you're looking for"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none"
        />
      </div>

      {/* Honeypot for bots: off screen, skipped by keyboard and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="flex items-start gap-2 text-left text-sm text-foreground">
        <input type="checkbox" name="consent" required className="mt-1 accent-[var(--primary)]" />
        <span>
          I agree that {businessName} may use these details to answer my enquiry.
          {privacyHref && (
            <>
              {" "}
              <a href={privacyHref} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                Read the privacy policy
              </a>
              .
            </>
          )}
        </span>
      </label>

      {status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {errorMessage || "Something went wrong — please try again."}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
      >
        {status === "loading" ? "Sending..." : "Send enquiry"}
      </button>
    </form>
  );
}
