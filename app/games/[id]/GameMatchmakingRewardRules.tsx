"use client";

import type { ReactNode } from "react";
import { ArrowRight, Ban, CircleCheck, CircleX, Flag, Gift, KeyRound, LogOut, Play, Send, Skull, Square, Trophy, UserPlus, Vote, type LucideIcon } from "lucide-react";
import { useTranslation } from "@/lib/i18n/use-translation";
import { seatColor } from "./GameMatchmakingScenarioDiagram";

const base = "game-matchmaking-reward-rules";

// Seats of the 2v2 example: A and C are team A (index 0), B and D team B (index 1).
const teamOf = (seat: string) => "AC".includes(seat) ? 0 : 1;

/** A seat letter coloured by its team, with an optional mark under it; faded when the seat sent nothing or left. */
function Seat({ id, seat, faded, mark }: { id: string; seat: string; faded?: boolean; mark?: ReactNode }) {
    return <span id={id} className="flex flex-col items-center gap-0.5">
        <span id={`${id}-badge`} className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ring-1 ${seatColor(teamOf(seat))} ${faded ? "opacity-35" : ""}`}>
            {seat}
        </span>
        <span id={`${id}-mark`} className="flex h-4 items-center gap-0.5">{mark}</span>
    </span>;
}

function Chip({ id, text, tone }: { id: string; text: string; tone?: "ok" | "bad" }) {
    const color = tone === "ok" ? "bg-emerald-500/15 text-emerald-200" : tone === "bad" ? "bg-rose-500/15 text-rose-200" : "bg-muted text-foreground";
    return <code id={id} className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${color}`}>{text}</code>;
}

function Count({ id, text }: { id: string; text: string }) {
    return <span id={id} className="text-xs font-semibold tabular-nums">{text}</span>;
}

// Small icons used inside the pictures; every one gets its own id.
const icon = (Icon: LucideIcon, id: string, color: string, size = "h-3.5 w-3.5") =>
    <Icon id={id} className={`${size} shrink-0 ${color}`} aria-hidden="true"/>;
const arrow = (id: string) => icon(ArrowRight, id, "text-muted-foreground");
const sent = (id: string) => icon(Send, id, "text-sky-300", "h-3 w-3");
const win = (id: string) => icon(Trophy, id, "text-amber-400");
const lose = (id: string) => icon(Skull, id, "text-rose-400");
const none = (id: string) => icon(Ban, id, "text-muted-foreground");
const left = (id: string) => icon(LogOut, id, "text-muted-foreground", "h-3 w-3");

/** The match timeline of step 1, with the send placed while playing or after the end. */
function Timeline({ id, late }: { id: string; late?: boolean }) {
    const send = <span id={`${id}-send`} className={`flex items-center gap-0.5 rounded px-1 ${late ? "bg-rose-500/15" : "bg-emerald-500/15"}`}>
        {icon(Send, `${id}-send-icon`, late ? "text-rose-300" : "text-emerald-300", "h-3 w-3")}
    </span>;
    const line = (key: string) => <span id={`${id}-${key}`} className="h-px w-3 bg-muted-foreground/40"/>;
    return <span id={id} className="flex items-center gap-1">
        {icon(Play, `${id}-playing`, "text-emerald-400")}{line("line-1")}
        {!late && <>{send}{line("line-2")}</>}
        {icon(Flag, `${id}-vote`, "text-amber-400")}{line("line-3")}
        {icon(Square, `${id}-ended`, "text-muted-foreground")}
        {late && <>{line("line-4")}{send}</>}
    </span>;
}

type Row = [key: string, ok: boolean, picture: ReactNode];

const seats4 = ["A", "B", "C", "D"];

// Each step lists its cases; a case is one row with its picture, its sentence and a check or a cross.
const steps: [string, LucideIcon, Row[]][] = [
    ["send", Send, [
        ["sendRunning", true, <Timeline key="t" id={`${base}-sendRunning-timeline`}/>],
        ["sendEnded", false, <Timeline key="t" id={`${base}-sendEnded-timeline`} late/>],
        ["sendType", true, <Chip key="c" id={`${base}-sendType-chip`} text="event_type: game_reward"/>],
        ["sendTypeWrong", false, <Chip key="c" id={`${base}-sendTypeWrong-chip`} text="event_type: reward"/>],
    ]],
    ["key", KeyRound, [
        ["keyWinners", true, <><Chip key="c" id={`${base}-keyWinners-chip`} text="winners-AC"/>{arrow(`${base}-keyWinners-arrow`)}
            <Seat id={`${base}-keyWinners-A`} seat="A" mark={win(`${base}-keyWinners-A-win`)}/><Seat id={`${base}-keyWinners-C`} seat="C" mark={win(`${base}-keyWinners-C-win`)}/></>],
        ["keyLosers", true, <><Chip key="c" id={`${base}-keyLosers-chip`} text="losers-BD"/>{arrow(`${base}-keyLosers-arrow`)}
            <Seat id={`${base}-keyLosers-B`} seat="B" mark={lose(`${base}-keyLosers-B-lose`)}/><Seat id={`${base}-keyLosers-D`} seat="D" mark={lose(`${base}-keyLosers-D-lose`)}/></>],
        ["keyOrder", true, <><Chip key="a" id={`${base}-keyOrder-a`} text="Winners-CA"/><span id={`${base}-keyOrder-equals`} className="text-muted-foreground">=</span>
            <Chip key="b" id={`${base}-keyOrder-b`} text="winners-AC"/></>],
        ["keyRepeat", false, <Chip key="c" id={`${base}-keyRepeat-chip`} text="winners-AAC" tone="bad"/>],
        ["keyUnknown", false, <Chip key="c" id={`${base}-keyUnknown-chip`} text="winners-E" tone="bad"/>],
        ["keyNone", false, <Chip key="c" id={`${base}-keyNone-chip`} text="winners-none" tone="bad"/>],
        ["keyOther", false, <><Chip key="a" id={`${base}-keyOther-a`} text="team-a-win" tone="bad"/><Chip key="b" id={`${base}-keyOther-b`} text="win-AC" tone="bad"/></>],
    ]],
    ["agree", Vote, [
        ["agreeMajority", true, <>{seats4.map(s => <Seat key={s} id={`${base}-agreeMajority-${s}`} seat={s} faded={s === "D"} mark={s !== "D" && sent(`${base}-agreeMajority-${s}-sent`)}/>)}
            <Count id={`${base}-agreeMajority-count`} text="3/4"/></>],
        ["agreeHalf", false, <>{seats4.map(s => <Seat key={s} id={`${base}-agreeHalf-${s}`} seat={s} faded={"BD".includes(s)} mark={"AC".includes(s) && sent(`${base}-agreeHalf-${s}-sent`)}/>)}
            <Count id={`${base}-agreeHalf-count`} text="2/4"/></>],
        ["agreeLeft", true, <>{seats4.map(s => <Seat key={s} id={`${base}-agreeLeft-${s}`} seat={s} faded={"BD".includes(s)}
            mark={s === "B" ? <>{sent(`${base}-agreeLeft-B-sent`)}{left(`${base}-agreeLeft-B-left`)}</> : s !== "D" && sent(`${base}-agreeLeft-${s}-sent`)}/>)}
            <Count id={`${base}-agreeLeft-count`} text="3/3"/></>],
        ["agreeTie", false, <><Chip key="a" id={`${base}-agreeTie-a`} text="winners-AC ×2"/><span id={`${base}-agreeTie-equals`} className="text-muted-foreground">=</span>
            <Chip key="b" id={`${base}-agreeTie-b`} text="winners-BD ×2"/></>],
        ["agreeSides", true, <><Chip key="a" id={`${base}-agreeSides-win`} text="winners-AC 4/4" tone="ok"/><Chip key="b" id={`${base}-agreeSides-lose`} text="losers-BD 1/4" tone="bad"/></>],
    ]],
    ["give", Gift, [
        ["giveBoth", true, <>{seats4.map(s => <Seat key={s} id={`${base}-giveBoth-${s}`} seat={s} mark={"AC".includes(s) ? win(`${base}-giveBoth-${s}-win`) : lose(`${base}-giveBoth-${s}-lose`)}/>)}</>],
        ["giveOverlap", true, <><Chip key="a" id={`${base}-giveOverlap-win`} text="winners-A"/><Chip key="b" id={`${base}-giveOverlap-lose`} text="losers-AB"/>{arrow(`${base}-giveOverlap-arrow`)}
            <Seat id={`${base}-giveOverlap-A`} seat="A" mark={win(`${base}-giveOverlap-A-win`)}/><Seat id={`${base}-giveOverlap-B`} seat="B" mark={lose(`${base}-giveOverlap-B-lose`)}/></>],
        ["giveNeither", false, <><Chip key="a" id={`${base}-giveNeither-win`} text="winners-A"/>{arrow(`${base}-giveNeither-arrow`)}
            {seats4.map(s => <Seat key={s} id={`${base}-giveNeither-${s}`} seat={s} mark={s === "A" ? win(`${base}-giveNeither-A-win`) : none(`${base}-giveNeither-${s}-none`)}/>)}</>],
        ["giveLeft", false, <><Seat id={`${base}-giveLeft-A`} seat="A" faded mark={left(`${base}-giveLeft-A-left`)}/>{arrow(`${base}-giveLeft-arrow`)}{none(`${base}-giveLeft-none`)}</>],
        ["giveJoiner", true, <><Seat id={`${base}-giveJoiner-old`} seat="B" faded mark={left(`${base}-giveJoiner-old-left`)}/>{arrow(`${base}-giveJoiner-arrow`)}
            <Seat id={`${base}-giveJoiner-new`} seat="B" mark={<>{icon(UserPlus, `${base}-giveJoiner-new-join`, "text-sky-300", "h-3 w-3")}{lose(`${base}-giveJoiner-new-lose`)}</>}/></>],
        ["giveAborted", false, <>{icon(Square, `${base}-giveAborted-state`, "text-rose-400", "h-4 w-4")}{arrow(`${base}-giveAborted-arrow`)}{none(`${base}-giveAborted-none`)}</>],
        ["giveOnce", true, <><Chip key="c" id={`${base}-giveOnce-chip`} text="winners-AC ×2"/>{arrow(`${base}-giveOnce-arrow`)}
            {icon(Gift, `${base}-giveOnce-gift`, "text-amber-400", "h-4 w-4")}<Count id={`${base}-giveOnce-count`} text="×1"/></>],
    ]],
];

/** The third scenario tab: how the server accepts a game_reward event and gives the packs, one illustrated row per case. */
export function GameMatchmakingRewardRules() {
    const { t } = useTranslation();
    const tr = (key: string) => t(`matchmaking.scenarios.rewardRules.${key}`);
    return <section id={base} className="space-y-4 text-sm" aria-labelledby={`${base}-title`}>
        <p id={`${base}-title`} className="text-muted-foreground">{tr("title")}</p>
        {steps.map(([step, StepIcon, rows], index) => <div id={`${base}-${step}`} key={step} className="space-y-1">
            <h4 id={`${base}-${step}-title`} className="flex items-center gap-2 font-semibold">
                <span id={`${base}-${step}-number`} className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-300">{index + 1}</span>
                <StepIcon id={`${base}-${step}-icon`} className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true"/>
                {tr(`${step}Title`)}
            </h4>
            <ul id={`${base}-${step}-rows`} className="divide-y">
                {rows.map(([key, ok, picture]) => {
                    const rowId = `${base}-${key}`;
                    const Mark = ok ? CircleCheck : CircleX;
                    return <li id={rowId} key={key} className="grid items-center gap-x-4 gap-y-1 py-2 sm:grid-cols-[17rem_1fr_auto]">
                        <span id={`${rowId}-picture`} className="flex flex-wrap items-center gap-1.5">{picture}</span>
                        <span id={`${rowId}-text`} className="text-muted-foreground">{tr(key)}</span>
                        <Mark id={`${rowId}-mark`} className={`h-4 w-4 shrink-0 ${ok ? "text-emerald-400" : "text-rose-400"}`} aria-label={t(`matchmaking.scenarios.status_${ok ? "ok" : "refused"}`)}/>
                    </li>;
                })}
            </ul>
        </div>)}
    </section>;
}
