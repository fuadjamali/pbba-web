"use client";

import { useState } from "react";
import { IconUsers, IconHistory, IconMenu2, IconX, IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import { nameInitial } from "@/lib/nameInitial";

// One member card — identical markup for current and former views, so switching views never
// looks like a different feature, just a different roster.
function MemberCard({ member }) {
  return (
    <div data-reveal="" className="glass-surface shine rounded-2xl p-6 text-center transition-transform duration-300 hover:-translate-y-1">
      {member.photo ? (
        <img
          src={member.photo}
          alt=""
          className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-primary/20"
        />
      ) : (
        <div className="btn-glossy mx-auto flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold text-primary-foreground">
          {nameInitial(member.name)}
        </div>
      )}
      <p className="mt-4 font-semibold text-foreground">{member.name}</p>
      {member.title && (
        <p className="mt-2 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {member.title}
        </p>
      )}
    </div>
  );
}

function RosterGroup({ group }) {
  return (
    <div>
      <h2 className="flex items-center justify-center gap-2.5 text-xl font-bold text-foreground sm:text-2xl">
        <span className="h-2 w-2 rounded-full bg-accent" />
        {group.name}
      </h2>
      <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {group.members.map((member) => (
          <MemberCard key={member.id} member={member} />
        ))}
      </div>
    </div>
  );
}

// `currentTeams`/`formerTeams` are both the same shape as lib/teamMembers.js's groupByTeam()
// output: [{ id, name, members: [...] }]. formerTeams only ever contains teams that actually
// have at least one effectively-former member (whole team retired, or one person left early —
// see getFormerTeamsWithMembers's comment) — so the nav only ever offers views with content.
export default function TeamRoster({ currentTeams, formerTeams }) {
  // null = viewing "Current Team"; otherwise the id of the former team group being viewed.
  const [selectedFormerId, setSelectedFormerId] = useState(null);
  // null = show every current team stacked; otherwise just that one team's id — lets someone
  // jump straight to e.g. "Executive Committee" instead of scrolling past every other current
  // team first.
  const [selectedCurrentId, setSelectedCurrentId] = useState(null);
  const [currentTreeOpen, setCurrentTreeOpen] = useState(true);
  const [navOpen, setNavOpen] = useState(false);

  const selectedFormerGroup = formerTeams.find((g) => g.id === selectedFormerId) || null;
  const viewingCurrent = selectedFormerGroup === null;
  const visibleCurrentTeams =
    selectedCurrentId === null ? currentTeams : currentTeams.filter((t) => t.id === selectedCurrentId);
  const selectedCurrentTeam = currentTeams.find((t) => t.id === selectedCurrentId) || null;

  function selectFormer(formerId) {
    setSelectedFormerId(formerId);
    setNavOpen(false);
  }

  function selectCurrent(currentId) {
    setSelectedFormerId(null);
    setSelectedCurrentId(currentId);
    setNavOpen(false);
  }

  const hasFormerTeams = formerTeams.length > 0;
  const showCurrentSubList = currentTeams.length > 1;
  const showNav = hasFormerTeams || showCurrentSubList;

  const mobileLabel = viewingCurrent
    ? selectedCurrentTeam
      ? selectedCurrentTeam.name
      : "Current Team"
    : `Former ${selectedFormerGroup.name}`;

  return (
    <div className={showNav ? "mt-10 sm:grid sm:grid-cols-[220px_1fr] sm:gap-10" : "mt-10"}>
      {showNav && (
        <>
          {/* Mobile: collapsible toggle above the roster instead of a permanent sidebar. */}
          <button
            type="button"
            onClick={() => setNavOpen((open) => !open)}
            className="mb-4 flex w-full items-center justify-between rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground sm:hidden"
          >
            <span className="flex items-center gap-2">
              {viewingCurrent ? <IconUsers size={16} /> : <IconHistory size={16} />}
              {mobileLabel}
            </span>
            {navOpen ? <IconX size={16} /> : <IconMenu2 size={16} />}
          </button>

          <nav className={`${navOpen ? "block" : "hidden"} mb-8 sm:mb-0 sm:block`}>
            <div className="space-y-1 sm:sticky sm:top-24">
              <div
                className={`flex w-full items-center rounded-lg text-sm font-medium transition ${
                  viewingCurrent && !selectedCurrentTeam
                    ? "btn-glossy text-primary-foreground"
                    : "text-foreground hover:bg-surface-alt"
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectCurrent(null)}
                  className="flex flex-1 items-center gap-2 px-3 py-2 text-left"
                >
                  <IconUsers size={16} className="shrink-0" />
                  Current Team
                </button>
                {showCurrentSubList && (
                  <button
                    type="button"
                    onClick={() => setCurrentTreeOpen((open) => !open)}
                    aria-label={currentTreeOpen ? "Collapse current teams" : "Expand current teams"}
                    className="px-2 py-2"
                  >
                    {currentTreeOpen ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
                  </button>
                )}
              </div>
              {showCurrentSubList && currentTreeOpen && (
                <div className="ml-3 space-y-1 border-l border-border pl-3">
                  {currentTeams.map((team) => (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => selectCurrent(team.id)}
                      className={`block w-full rounded-lg px-3 py-1.5 text-left text-sm transition ${
                        viewingCurrent && selectedCurrentId === team.id
                          ? "font-semibold text-primary"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      {team.name}
                    </button>
                  ))}
                </div>
              )}
              {formerTeams.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => selectFormer(group.id)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                    selectedFormerId === group.id
                      ? "btn-glossy text-primary-foreground"
                      : "text-foreground hover:bg-surface-alt"
                  }`}
                >
                  <IconHistory size={16} className="shrink-0" />
                  Former {group.name}
                </button>
              ))}
            </div>
          </nav>
        </>
      )}

      <div className="space-y-12">
        {viewingCurrent ? (
          visibleCurrentTeams.length === 0 ? (
            <p className="text-center text-muted">No current team members yet.</p>
          ) : (
            visibleCurrentTeams.map((group) => <RosterGroup key={group.id} group={group} />)
          )
        ) : (
          <RosterGroup group={selectedFormerGroup} />
        )}
      </div>
    </div>
  );
}
