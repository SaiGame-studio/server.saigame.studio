"use client";

import type { ReactNode } from "react";
import { Ban, LogOut, Send, Skull, Trophy, User } from "lucide-react";
import type { RewardSeat, ScenarioTeam } from "@/lib/matchmaking-scenarios";
import { useTranslation } from "@/lib/i18n/use-translation";

// Team colours by team index (A, B, C…); seats without teams use the neutral colour.
const teamColors = ["bg-sky-500/25 text-sky-200 ring-sky-400/60", "bg-orange-500/25 text-orange-200 ring-orange-400/60",
    "bg-emerald-500/25 text-emerald-200 ring-emerald-400/60", "bg-violet-500/25 text-violet-200 ring-violet-400/60",
    "bg-pink-500/25 text-pink-200 ring-pink-400/60", "bg-yellow-500/25 text-yellow-200 ring-yellow-400/60",
    "bg-teal-500/25 text-teal-200 ring-teal-400/60", "bg-red-500/25 text-red-200 ring-red-400/60"];
const neutralColor = "bg-slate-500/25 text-slate-200 ring-slate-400/60";
// The tinted area and label colour of each team group, in the same order.
const teamGroups = ["bg-sky-500/10 text-sky-300", "bg-orange-500/10 text-orange-300", "bg-emerald-500/10 text-emerald-300",
    "bg-violet-500/10 text-violet-300", "bg-pink-500/10 text-pink-300", "bg-yellow-500/10 text-yellow-300",
    "bg-teal-500/10 text-teal-300", "bg-red-500/10 text-red-300"];
const neutralGroup = "bg-slate-500/10 text-slate-300";

export function seatColor(team: number | null) {
    return team === null ? neutralColor : teamColors[team % teamColors.length];
}

function groupColor(team: number | null) {
    return team === null ? neutralGroup : teamGroups[team % teamGroups.length];
}

/** A team's tinted area with its label; seats without teams share one "No teams" area. */
function TeamGroup({ id, team, children }: { id: string; team: number | null; children: ReactNode }) {
    const { t } = useTranslation();
    return <div id={id} className={`space-y-1.5 rounded-md px-2.5 py-2 ${groupColor(team)}`}>
        <div id={`${id}-label`} className="text-xs font-semibold">
            {team === null ? t("matchmaking.scenarios.noTeamLabel") : t("matchmaking.scenarios.teamLabel", { team: String.fromCharCode(65 + team) })}
        </div>
        <div id={`${id}-seats`} className="flex flex-wrap items-end gap-2">{children}</div>
    </div>;
}

// Avatar colours by party (Party 1, Party 2…): members of one party share a colour. Solo players are grey.
const partyColors = ["bg-amber-400 text-amber-950", "bg-fuchsia-400 text-fuchsia-950", "bg-lime-400 text-lime-950", "bg-rose-400 text-rose-950"];
const soloColor = "bg-slate-500 text-slate-100";

/**
 * The teams of a simulated match. Each team keeps its tinted area; inside it every player is an avatar coloured
 * by party, so players who searched together are easy to spot. Dashed circles are seats left empty.
 */
export function TeamDiagram({ id, teams, size }: { id: string; teams: ScenarioTeam[]; size: number }) {
    const { t } = useTranslation();
    // Number the parties across the whole match, in seating order.
    let parties = 0;
    const numbered = teams.map(team => team.groups.map(members => members > 1 ? ++parties : 0));
    const hasSolo = teams.some(team => team.groups.some(members => members <= 1));
    return <div id={id} className="space-y-2 py-1">
        <div id={`${id}-teams`} className="flex flex-wrap gap-3">
            {teams.map((team, index) => {
                const teamIndex = team.label ? team.label.charCodeAt(0) - 65 : null;
                const teamId = `${id}-team-${team.label ?? "none"}`;
                const empty = Math.max(0, size - team.players);
                return <TeamGroup id={teamId} key={team.label ?? index} team={teamIndex}>
                    {team.groups.flatMap((members, g) => {
                        const party = numbered[index][g];
                        const color = party ? partyColors[(party - 1) % partyColors.length] : soloColor;
                        const label = party ? t("matchmaking.scenarios.partyLabel", { number: party, count: members }) : t("matchmaking.scenarios.soloPlayer");
                        return Array.from({ length: members }, (_, m) => {
                            const personId = `${teamId}-search-${g}-player-${m}`;
                            return <span id={personId} key={personId} title={label}
                                className={`flex h-8 w-8 items-center justify-center rounded-full ${color}`}>
                                <User id={`${personId}-icon`} className="h-4 w-4" aria-hidden="true"/>
                                <span className="sr-only">{label}</span>
                            </span>;
                        });
                    })}
                    {Array.from({ length: empty }, (_, i) => <span id={`${teamId}-empty-${i}`} key={`empty-${i}`}
                        title={t("matchmaking.scenarios.emptySeat")}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-current opacity-50">
                        <span className="sr-only">{t("matchmaking.scenarios.emptySeat")}</span>
                    </span>)}
                </TeamGroup>;
            })}
        </div>
        {(parties > 0 || hasSolo) && <ul id={`${id}-legend`} className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {Array.from({ length: parties }, (_, p) => <li id={`${id}-legend-party-${p + 1}`} key={p} className="flex items-center gap-1.5">
                <span className={`h-3 w-3 rounded-full ${partyColors[p % partyColors.length]}`} aria-hidden="true"/>
                {t("matchmaking.scenarios.partyShort", { number: p + 1 })}
            </li>)}
            {hasSolo && <li id={`${id}-legend-solo`} className="flex items-center gap-1.5">
                <span className={`h-3 w-3 rounded-full ${soloColor}`} aria-hidden="true"/>
                {t("matchmaking.scenarios.soloPlayer")}
            </li>}
        </ul>}
    </div>;
}

/** Every seat of a reward scenario: the event its client sends and the packs it opens. */
export function RewardDiagram({ id, seats }: { id: string; seats: RewardSeat[] }) {
    const { t } = useTranslation();
    const teams = [...new Set(seats.map(seat => seat.team))];
    return <div id={id} className="flex flex-wrap gap-3 py-1">
        {teams.map(team => {
            const groupId = `${id}-team-${team === null ? "none" : String.fromCharCode(65 + team)}`;
            return <TeamGroup id={groupId} key={team ?? "none"} team={team}>
                {seats.filter(seat => seat.team === team).map(seat => {
                    const seatId = `${id}-seat-${seat.seat}`;
                    const left = seat.outcome === "left";
                    return <div id={seatId} key={seat.seat} className="flex w-[6.5rem] flex-col items-center gap-1 text-center text-foreground">
                        <span id={`${seatId}-badge`} className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ring-1 ${seatColor(seat.team)} ${left ? "opacity-40" : ""}`}>
                            {seat.seat}
                        </span>
                        <span id={`${seatId}-sends`} className="flex min-h-5 max-w-full flex-col items-center gap-0.5 font-mono text-[11px] text-muted-foreground">
                            {seat.sends?.map((content, c) => <span id={`${seatId}-sends-${c}`} key={content} className="flex max-w-full items-center gap-1">
                                <Send id={`${seatId}-sends-${c}-icon`} className="h-3 w-3 shrink-0" aria-hidden="true"/>
                                <span className="truncate" title={content}>{content}</span>
                            </span>)}
                        </span>
                        <SeatOutcome id={`${seatId}-outcome`} seat={seat} label={t(`matchmaking.scenarios.outcome_${seat.outcome}`, { seat: seat.seat, count: seat.packs ?? 0 })}/>
                    </div>;
                })}
            </TeamGroup>;
        })}
    </div>;
}

function SeatOutcome({ id, seat, label }: { id: string; seat: RewardSeat; label: string }) {
    const icon = {
        win: <Trophy id={`${id}-icon`} className="h-4 w-4 text-amber-400" aria-hidden="true"/>,
        lose: <Skull id={`${id}-icon`} className="h-4 w-4 text-rose-400" aria-hidden="true"/>,
        left: <LogOut id={`${id}-icon`} className="h-4 w-4 text-muted-foreground" aria-hidden="true"/>,
        nothing: <Ban id={`${id}-icon`} className="h-4 w-4 text-muted-foreground" aria-hidden="true"/>,
        pending: null,
    }[seat.outcome];
    if (!icon) return <span id={id} className="min-h-5"/>;
    const packs = seat.outcome === "win" || seat.outcome === "lose" ? `×${seat.packs ?? 0}` : "";
    return <span id={id} title={label} className="flex min-h-5 items-center gap-1 text-xs font-semibold tabular-nums">
        {icon}{packs}
        <span className="sr-only">{label}</span>
    </span>;
}
