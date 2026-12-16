"use client";

import { useState } from "react";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

const STATUS_STYLE = {
  Active: "text-green-600 dark:text-green-400",
  Expired: "text-yellow-600 dark:text-yellow-400",
  Suspended: "text-red-600 dark:text-red-400",
  Closed: "text-gray-500 dark:text-gray-400",
};

export default function MembershipPage() {
  const [lastName, setLastName] = useState("");
  const [postcode, setPostcode] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch("/api/verify-membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lastName, postcode }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      setResult(data);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>

      <main className="mx-auto max-w-md px-6 py-16">
        <h1 className="text-center text-3xl font-bold">Check your membership status</h1>
        <p className="mt-2 text-center text-muted">
          Enter your last name and postcode to verify your membership.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground">Last name</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground">Postcode</label>
            <input
              type="text"
              required
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              className={fieldClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            {loading ? "Checking..." : "Check status"}
          </button>
        </form>

        {error && (
          <p className="mt-4 text-center text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        {result && (
          <div className="mt-6 rounded-xl glass-surface shine p-6 text-center">
            {result.found ? (
              <>
                <p className="text-sm text-muted">
                  {result.firstName} {result.lastName} &middot; {result.memberId}
                </p>
                <p className={`mt-2 text-2xl font-bold ${STATUS_STYLE[result.status] || ""}`}>
                  {result.status}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">
                No matching membership found. Check your details and try again.
              </p>
            )}
          </div>
        )}

        <p className="mt-10 text-center text-sm text-muted">
          Prefer to manage your account online?{" "}
          <a href="/member/login" className="font-medium text-accent hover:underline">
            Log in
          </a>{" "}
          or{" "}
          <a href="/member/signup" className="font-medium text-accent hover:underline">
            create an account
          </a>
          .
        </p>
      </main>
    </>
  );
}
