"use client";

import { useState, useSyncExternalStore } from "react";
import { CONSENT_EVENT, CONSENT_KEY, getConsent } from "@/lib/consent";

export default function CookieConsent({ message, acceptLabel, declineLabel }) {
  // Read straight from localStorage on the client; the server render shows nothing.
  const needsConsent = useSyncExternalStore(
    () => () => {},
    () => getConsent() === null,
    () => false
  );
  const [dismissed, setDismissed] = useState(false);
  const visible = needsConsent && !dismissed;

  function respond(value) {
    window.localStorage.setItem(CONSENT_KEY, value);
    setDismissed(true);
    if (value === "accepted") {
      window.dispatchEvent(new Event(CONSENT_EVENT));
    }
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-x-4 bottom-6 z-30 mx-auto max-w-sm rounded-xl border border-border bg-surface p-4 shadow-lg sm:inset-x-auto sm:left-6 sm:mx-0">
      <p className="text-sm text-foreground">{message}</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => respond("declined")}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-alt"
        >
          {declineLabel}
        </button>
        <button
          type="button"
          onClick={() => respond("accepted")}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          {acceptLabel}
        </button>
      </div>
    </div>
  );
}
