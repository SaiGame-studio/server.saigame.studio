"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { LockKeyhole, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { changeEvent, listEvents, type ScriptEvent } from "@/lib/script-api";
import { ScriptTypeSelect } from "../ScriptTypeSelect";
import type { GameScript } from "@/types/script";

interface Props {
    children: (typeSelect: ReactNode) => ReactNode;
    script: GameScript;
    gameName: string;
    dirty: boolean;
    onChange: (script: GameScript) => void;
}

export function ScriptEvents({ script, gameName, dirty, onChange, children }: Props) {
    const { locale } = useLanguage();
    const { t } = useTranslation(locale);
    const label = (key: string) => t("scripts.events." + key);
    const [events, setEvents] = useState<ScriptEvent[]>([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const generation = useRef(0);
    const eventScript = script.script_type === "event_script";
    const bound = events.find(e => e.script_id === script.id);
    const load = useCallback(async () => {
        const request = ++generation.current;
        setBusy(true);
        setError("");
        try {
            const result = await listEvents(script.game_id);
            if (generation.current === request) {
                setEvents(result);
                setLoaded(true);
                return result;
            }
        } catch {
            if (generation.current === request) {
                setLoaded(false);
                setError("loadError");
            }
        } finally {
            if (generation.current === request) setBusy(false);
        }
    }, [script.game_id]);

    useEffect(() => {
        if (eventScript && script.is_active) void load();
        return () => { generation.current++; };
    }, [load, eventScript, script.is_active]);

    async function change(key: string) {
        if (busy || dirty || !loaded || !script.is_active) return;
        const detach = key === "unassigned";
        const event = detach ? bound : events.find(item => item.event_key === key);
        if (!event || (!detach && event.revision !== 0)) return;
        if (detach && !window.confirm(
            gameName + " / " + event.event_key + "\n" + script.name + "\n" + label("detachConfirm")
        )) return;
        setBusy(true);
        setError("");
        let switching = false;
        try {
            if (bound) {
                await changeEvent(script.game_id, bound, script.id, "detach");
                switching = !detach;
            }
            if (!detach) await changeEvent(script.game_id, event, script.id, "attach");
            await load();
        } catch (err) {
            if (switching && bound) {
                // An attach never replaces another member's binding on either side.
                try {
                    await changeEvent(script.game_id, bound, script.id, "attach");
                } catch {
                    // The new assignment may already have committed despite a lost response.
                }
            }
            const latest = await load();
            if (!latest) return;
            const actual = latest.find(item => item.script_id === script.id);
            if (detach ? !actual : actual?.event_key === key) return;
            if (switching && !actual) {
                setError("switchUnassigned");
                return;
            }
            setError(err instanceof ApiError && err.status === 409 ? "conflict" : "saveError");
        } finally {
            setBusy(false);
        }
    }

    const typeSelect = <ScriptTypeSelect id="script-events-type" script={script} busy={busy} dirty={dirty}
        setBusy={setBusy} setError={setError} onChange={onChange} />;

    return <>
        {children(typeSelect)}
        {(eventScript || error) && <section id="script-events" className="shrink-0 text-sm" aria-busy={busy}>
            {eventScript && <div id="script-events-header" className="flex flex-wrap items-center gap-2">
                {script.is_active && <>
                    <label id="script-events-label" htmlFor="script-events-trigger" className="text-xs font-medium">
                        {label("trigger")}
                    </label>
                    <Select value={bound?.event_key ?? "unassigned"} disabled={!loaded || busy || dirty}
                        onValueChange={key => void change(key)}>
                        <SelectTrigger id="script-events-trigger" aria-describedby="script-events-hint"
                            className="h-7 w-60 max-w-full px-2 text-xs">
                            <SelectValue id="script-events-value">
                                {bound?.event_key ?? (!loaded && !error ? label("loading") : loaded ? label("free") : "\u2014")}
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent id="script-events-options" className="max-w-[calc(100vw-2rem)]">
                            <SelectItem id="script-events-unassigned" value="unassigned" className="text-xs">
                                {label("free")}
                            </SelectItem>
                            {events.map(event => {
                                const occupied = event.revision > 0 && event !== bound;
                                const id = "script-events-option-" + event.event_key.replace(/[A-Z]/g, c => "-" + c.toLowerCase()).replace(/^-/, "");
                                return <SelectItem key={event.event_key} id={id} value={event.event_key}
                                    disabled={occupied} textValue={event.event_key} className="text-xs data-[disabled]:opacity-75">
                                    <span id={id + "-key"} className="flex items-center gap-1.5 font-medium">
                                        {occupied && <LockKeyhole id={id + "-lock"} className="size-3" aria-hidden />}
                                        {event.event_key}
                                    </span>
                                    <span id={id + "-detail"} className="block max-w-80 break-words text-muted-foreground">
                                        {occupied ? label("occupied") + " " + event.script_name : label(event.event_key)}
                                    </span>
                                </SelectItem>;
                            })}
                        </SelectContent>
                    </Select>
                    <Button id="script-events-refresh" variant="ghost" size="icon" className="size-7"
                        aria-label={t("scripts.tooltipRefresh")} disabled={busy} onClick={load}>
                        <RefreshCw id="script-events-refresh-icon" className={busy ? "size-3.5 animate-spin" : "size-3.5"} />
                    </Button>
                </>}
                <span id="script-events-hint" className="text-xs text-muted-foreground" role="status">
                    {dirty ? label("saveFirst") : !script.is_active ? label("inactive") : loaded && label(bound ? "bound" : "hint")}
                </span>
            </div>}
            {error && <p id="script-events-error" role="alert" className="mt-2 text-destructive">{label(error)}</p>}
        </section>}
    </>;
}
