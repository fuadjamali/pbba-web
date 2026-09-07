"use client";

import { useEffect, useRef, useState } from "react";
import { IconSearch, IconChevronDown } from "@tabler/icons-react";

const fieldClass =
  "w-full rounded-lg border border-border bg-surface py-2 pr-9 pl-9 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

// A type-to-search combobox for the Person field — the plain <select> it replaces became
// painful to scroll through once the directory grew past a handful of names. No dropdown
// library in this project yet, and this is a single field, so a small self-contained component
// beats pulling in a dependency for it. Submits like any other form field: a hidden
// `<input name="personId">` carries the actual id, kept in sync with whichever option is
// highlighted/clicked, so the surrounding <form action={...}> server action needs no changes.
export default function PersonSelect({ people, name = "personId", defaultValue, required }) {
  const initialPerson = people.find((p) => String(p.id) === String(defaultValue)) || null;
  const [query, setQuery] = useState(initialPerson?.name || "");
  const [selectedId, setSelectedId] = useState(initialPerson?.id ?? "");
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function onClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = q ? people.filter((p) => p.name.toLowerCase().includes(q)) : people;

  function choose(person) {
    setSelectedId(person.id);
    setQuery(person.name);
    setOpen(false);
  }

  function handleChange(e) {
    setQuery(e.target.value);
    setSelectedId("");
    setOpen(true);
  }

  return (
    <div ref={containerRef} className="relative">
      {/* type="hidden" inputs are excluded from HTML5 constraint validation entirely — `required`
          has no effect here, so it lives on the visible text input below instead. That still
          only guarantees non-empty *text*, not that it matches a real selection; a typed-but-
          not-chosen value submits as an empty personId, caught server-side (see
          team-members/actions.js's readForm). */}
      <input type="hidden" name={name} value={selectedId} />
      <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
      <input
        type="text"
        value={query}
        onChange={handleChange}
        onFocus={() => setOpen(true)}
        placeholder="Type to search people..."
        autoComplete="off"
        required={required}
        className={fieldClass}
      />
      <IconChevronDown
        size={16}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
      />

      {open && (
        <ul className="glass-surface absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg p-1 shadow-lg">
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">No people match &quot;{query}&quot;.</li>
          ) : (
            filtered.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => choose(person)}
                  className={`block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-surface-alt ${
                    person.id === selectedId ? "bg-primary/10 font-semibold text-primary" : "text-foreground"
                  }`}
                >
                  {person.name}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
