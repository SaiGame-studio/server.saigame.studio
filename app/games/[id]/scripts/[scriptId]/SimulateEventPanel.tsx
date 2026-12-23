"use client";

import { useState } from "react";
import { FlaskConical, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ApiError } from "@/lib/api-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { createGamerProgress, simulateEvent } from "@/lib/script-api";

const EVENT_KEYS = ["onGamerProgressCreated", "PlayerFinishMatch", "MatchFinished"];

interface Props {
    gameId: string;
    scriptId: string;
    dirty: boolean;
    active: boolean;
}

export function SimulateEventPanel({ gameId, scriptId, dirty, active }: Props) {
    const { locale } = useLanguage();
    const { t } = useTranslation(locale);
    const label = (key: string) => t("scripts.events." + key);
    const storageKey = `simulate_event_${scriptId}`;
    const [eventKey, setEventKey] = useState(() => {
        const saved = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
        return saved && EVENT_KEYS.includes(saved) ? saved : EVENT_KEYS[0];
    });
    const [running, setRunning] = useState(false);
    const [result, setResult] = useState("");
    const [duration, setDuration] = useState<number | null>(null);
    const [noProfile, setNoProfile] = useState(false);
    const [creatingProfile, setCreatingProfile] = useState(false);
    const blocked = dirty ? "simSaveFirst" : !active ? "simInactive" : "";

    function selectEvent(key: string) {
        setEventKey(key);
        localStorage.setItem(storageKey, key);
    }

    async function simulate() {
        setRunning(true);
        setResult("");
        setDuration(null);
        setNoProfile(false);
        try {
            const run = await simulateEvent(gameId, scriptId, eventKey);
            setDuration(run.duration_ms);
            setResult(JSON.stringify(run, null, 2));
        } catch (error: unknown) {
            if (error instanceof ApiError && error.data?.message_code === "EVENT_SIMULATION_NO_PROFILE") {
                setNoProfile(true);
                return;
            }
            const detail = error instanceof ApiError && error.data ? JSON.stringify(error.data, null, 2)
                : error instanceof Error ? error.message : String(error);
            setResult(`${t("scripts.runErrorPrefix")}: ${detail}`);
        } finally {
            setRunning(false);
        }
    }

    async function createProfile() {
        setCreatingProfile(true);
        try {
            await createGamerProgress(gameId);
            setNoProfile(false);
        } catch (error: unknown) {
            if (error instanceof ApiError && error.status === 409) setNoProfile(false);
            else setResult(`${t("scripts.runErrorPrefix")}: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setCreatingProfile(false);
        }
    }

    return (
        <>
            <Separator id="script-simulate-separator" />
            <section id="script-simulate-panel" className="px-6 py-3 flex flex-col gap-2 scroll-mt-[60px]" style={{ height: "60vh" }}>
                <div id="script-simulate-toolbar" className="flex flex-wrap items-center gap-2 shrink-0">
                    <p id="script-simulate-title" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                        <FlaskConical id="script-simulate-title-icon" className="h-3.5 w-3.5" />
                        {label("simTitle")}
                    </p>
                    <label id="script-simulate-event-label" htmlFor="script-simulate-event-trigger" className="text-xs ml-2">
                        {label("simEvent")}
                    </label>
                    <Select value={eventKey} onValueChange={selectEvent} disabled={running}>
                        <SelectTrigger id="script-simulate-event-trigger" className="h-7 w-60 max-w-full px-2 text-xs">
                            <SelectValue id="script-simulate-event-value">{eventKey}</SelectValue>
                        </SelectTrigger>
                        <SelectContent id="script-simulate-event-options">
                            {EVENT_KEYS.map(key => (
                                <SelectItem key={key} id={`script-simulate-event-${key}`} value={key} textValue={key} className="text-xs">
                                    <span className="block font-medium">{key}</span>
                                    <span className="block max-w-80 break-words text-muted-foreground">{label(key)}</span>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button id="script-simulate-button" type="button" size="sm" className="h-7 gap-1.5"
                        onClick={simulate} disabled={running || !!blocked}>
                        {running
                            ? <Loader2 id="script-simulate-button-spinner" className="h-3.5 w-3.5 animate-spin" />
                            : <FlaskConical id="script-simulate-button-icon" className="h-3.5 w-3.5" />}
                        {label("simButton")}
                    </Button>
                    <span id="script-simulate-endpoint" className="text-muted-foreground/60 text-[10px]">
                        POST /api/v1/games/{gameId}/scripts/{scriptId}/simulate-event
                    </span>
                </div>
                {blocked && <p id="script-simulate-hint" role="status" className="text-xs shrink-0 text-muted-foreground">
                    {label(blocked)}
                </p>}
                {noProfile && (
                    <div id="script-simulate-no-profile" role="alert" className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 shrink-0">
                        <span id="script-simulate-no-profile-message">{label("simNoProfile")}</span>
                        <Button id="script-simulate-create-profile-button" type="button" size="sm" variant="secondary"
                            className="h-7 gap-1.5 px-2 text-xs" onClick={createProfile} disabled={creatingProfile}>
                            {creatingProfile && <Loader2 id="script-simulate-create-profile-spinner" className="h-3.5 w-3.5 animate-spin" />}
                            {creatingProfile ? t("scripts.creatingProfile") : t("scripts.createProfile")}
                        </Button>
                    </div>
                )}
                <div id="script-simulate-result-heading" className="flex items-center gap-2 shrink-0">
                    <p id="script-simulate-result-title" className="text-[10px] text-muted-foreground uppercase tracking-wide">{t("scripts.runResult")}</p>
                    {duration != null && <span id="script-simulate-duration" className="text-[10px] text-emerald-500 font-mono tabular-nums">{duration}ms</span>}
                </div>
                <div id="script-simulate-result-container" className="flex-1 min-h-0 rounded-lg border border-zinc-700 bg-[#1e1e1e] overflow-auto">
                    {running ? (
                        <div id="script-simulate-running-state" className="flex items-center justify-center h-full gap-2 text-muted-foreground">
                            <Loader2 id="script-simulate-running-spinner" className="h-4 w-4 animate-spin" />
                            <span id="script-simulate-running-label" className="text-xs">{t("scripts.running")}</span>
                        </div>
                    ) : result ? (
                        <pre id="script-simulate-result-output" className="p-3 text-xs font-mono text-zinc-300 whitespace-pre-wrap break-all">{result}</pre>
                    ) : (
                        <div id="script-simulate-result-empty" className="flex items-center justify-center h-full text-muted-foreground/40 px-4 text-center">
                            <span id="script-simulate-result-placeholder" className="text-xs">{label("simPlaceholder")}</span>
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}
