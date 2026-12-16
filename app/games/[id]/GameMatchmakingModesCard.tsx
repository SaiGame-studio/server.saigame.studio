"use client";

import { useEffect, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { InlineEditField } from "./InlineEditField";
import { ApiError } from "@/lib/api-client";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { createTwoPlayerMode, listMatchmakingModes, saveMatchmakingMode, type MatchmakingMode } from "@/lib/game-matchmaking-api";
import { useTranslation } from "@/lib/i18n/use-translation";

const switches = [
    { field: "enabled", label: "enabled" },
    { field: "public_enabled", label: "publicEnabled" },
    { field: "private_enabled", label: "privateEnabled" },
] as const;

type Toggle = (typeof switches)[number]["field"];

const summaryFields = [
    { field: "player_count", label: "playerCount" },
    { field: "team_setup", label: "teamSetup" },
    { field: "team_count", label: "teamCount" },
    { field: "team_size", label: "teamSize" },
    { field: "min_players_to_start", label: "minPlayersToStart" },
    { field: "game_rule", label: "rule" },
    { field: "client_transport", label: "transport" },
    { field: "max_wait_seconds", label: "maxWait" },
    { field: "is_current", label: "current" },
] as const;

type Field = (typeof summaryFields)[number]["field"];

function numberRange(mode: MatchmakingMode, field: Field): [number, number] | null {
    if (field === "max_wait_seconds") return [30, 600];
    if (mode.game_rule !== "external") return null;
    const seats = Math.max(mode.private_max_players, mode.min_players_to_start);
    if (field === "team_count") return [Math.ceil(seats / mode.team_size), 4];
    if (field === "team_size") {
        const min = Math.max(mode.max_party_size, Math.ceil(seats / mode.team_count));
        return [min, mode.public_enabled && !mode.solo_fill ? mode.max_party_size : 8];
    }
    if (field === "min_players_to_start") return [1, mode.team_count * mode.team_size];
    return null;
}

export function GameMatchmakingModesCard({ gameId }: { gameId: string }) {
    const { t } = useTranslation();
    const [modes, setModes] = useState<MatchmakingMode[] | null>(null);
    const [modeKey, setModeKey] = useState("");
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [editing, setEditing] = useState<Field | null>(null);
    const [draft, setDraft] = useState("");
    const [fieldError, setFieldError] = useState("");
    const [saving, setSaving] = useState(false);
    const createPending = useRef(false);
    const createNonce = useRef<string | null>(null);
    const lastCreate = useRef(0);
    const selectionKey = `game-matchmaking-mode-${gameId}`;
    const selectedMode = modes?.find(mode => mode.mode_key === modeKey);

    function choose(mode: MatchmakingMode) {
        setFieldError("");
        setModeKey(mode.mode_key);
        sessionStorage.setItem(selectionKey, mode.mode_key);
    }

    useEffect(() => {
        let active = true;
        setError(null);
        setModes(null);
        listMatchmakingModes(gameId)
            .then(value => {
                if (!active) return;
                setModes(value);
                const lastKey = sessionStorage.getItem(selectionKey);
                setModeKey(value.find(mode => mode.mode_key === lastKey)?.mode_key ?? value[0]?.mode_key ?? "");
            })
            .catch(() => { if (active) setError("matchmaking.loadFailed"); });
        return () => { active = false; };
    }, [gameId, selectionKey]);

    async function create() {
        if (!modes || creating || createPending.current || Date.now() - lastCreate.current < 650) return;
        createPending.current = true;
        setCreating(true);
        setError(null);
        try {
            createNonce.current ??= Array.from(crypto.getRandomValues(new Uint8Array(16)),
                byte => byte.toString(16).padStart(2, "0")).join("");
            const created = await createTwoPlayerMode(gameId, createNonce.current);
            createNonce.current = null;
            lastCreate.current = Date.now();
            setModes(current => [...(current ?? []).filter(item => item.mode_key !== created.mode_key), created]
                .sort((a, b) => a.mode_key.localeCompare(b.mode_key)));
            choose(created);
        } catch {
            setError("matchmaking.createFailed");
        } finally {
            createPending.current = false;
            setCreating(false);
        }
    }

    async function saveField(mode: MatchmakingMode, field: Field) {
        if (saving || field === "player_count" || field !== editing || field === "client_transport" || field === "is_current") return false;
        const previous = mode[field];
        const range = numberRange(mode, field);
        if (range && (!/^\d+$/.test(draft) || Number(draft) < range[0] || Number(draft) > range[1])) {
            setFieldError(t("matchmaking.range", { min: range[0], max: range[1] }));
            return false;
        }
        const next = range ? Number(draft) : draft;
        if (next === previous) {
            setEditing(null);
            return true;
        }
        return persist(mode, field, next);
    }

    async function persist(mode: MatchmakingMode, field: Field | Toggle, next: boolean | number | string) {
        if (saving || creating) return false;
        setError(null);
        setSaving(true);
        setFieldError("");
        try {
            // PUT replaces the complete settings. Reject a stale card before sending a new version.
            const latest = (await listMatchmakingModes(gameId)).find(item => item.mode_key === mode.mode_key);
            if (!latest || latest.rules_version !== mode.rules_version) {
                setFieldError(t("matchmaking.conflict"));
                return false;
            }
            const { mode_key, studio_id, game_id, is_current, rules_version, created_at, ...settings } = latest;
            const updated = { ...settings, [field]: next };
            if (updated.game_rule !== "external" && updated.enabled && !updated.private_enabled && !updated.public_enabled) {
                setFieldError(t("matchmaking.duelAccess"));
                return false;
            }
            const result = await saveMatchmakingMode(gameId, mode_key, updated);
            setModes(current => current?.map(item => item.mode_key === mode_key ? result : item) ?? null);
            setEditing(null);
            return true;
        } catch (err) {
            const code = err instanceof ApiError ? err.data?.message_code : undefined;
            setFieldError(t(code === "MATCHMAKING_MODE_CONFLICT" ? "matchmaking.conflict" : "matchmaking.saveFailed"));
            return false;
        } finally {
            setSaving(false);
        }
    }

    function lock(id: string, reason: string) {
        return <span id={`${id}-lock`} className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
            <LockKeyhole id={`${id}-lock-icon`} className="h-3 w-3" aria-hidden="true"/>{t(`matchmaking.${reason}`)}
        </span>;
    }

    function renderField(mode: MatchmakingMode, field: Field, label: string) {
        const id = `game-matchmaking-summary-${field}`;
        const value = mode[field];
        if (field === "player_count" || field === "team_setup") {
            if (mode.game_rule === "external" || value == null) return null;
        }
        const display = field === "team_setup" ? t(`matchmaking.${value}`)
            : mode.team_setup === "neutral" && (field === "team_count" || field === "team_size") ? "—"
            : typeof value === "boolean" ? t(value ? "matchmaking.on" : "matchmaking.off") : value;
        const range = numberRange(mode, field);
        const fixed = field === "player_count" || field === "is_current" || field === "client_transport" ||
            (field === "game_rule" && value === "external") ||
            (typeof value === "number" && (!range || range[0] >= range[1]));
        if (fixed) {
            const reason = field === "team_count" || field === "team_size"
                ? (mode.game_rule === "external" ? "fixed" : "derived")
                : field === "is_current" ? "system" : field === "client_transport" ? "httpOnly"
                : mode.game_rule === "external" ? "fixed" : "fixedDuel";
            return <div id={`${id}-row`} key={field} className="min-w-0 space-y-2">
                <div id={`${id}-label`} className="text-sm font-medium">{label}</div>
                <div id={id} className="flex min-h-9 flex-wrap items-center gap-2 text-sm tabular-nums">
                    {field === "player_count" ? <strong id="game-matchmaking-player-count" className="text-2xl">{display}</strong> : display}
                    {lock(id, reason)}
                </div>
            </div>;
        }
        const active = editing === field;
        const options = field === "team_setup"
            ? [["neutral", "neutral"], ["coop", "coop"], ["versus", "versus"]]
            : [["turn_based", "turns"], ["client_defined", "clientDefined"]];
        const input = {
            id: `${id}-input`, "aria-label": label, value: draft, disabled: saving, autoFocus: true,
            className: "h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm",
            "aria-invalid": !!fieldError, "aria-describedby": fieldError ? `${id}-error` : undefined,
        };
        function change(value: string) {
            setDraft(value);
            setFieldError("");
        }
        return <div id={`${id}-row`} key={field} className={active ? "col-span-full min-w-0 lg:col-span-3"
            : field === "team_setup" ? "col-span-2 min-w-0" : "min-w-0"}>
            <InlineEditField id={id} label={label} display={display} disabled={creating || saving || !!editing}
                onEdit={() => { setEditing(field); change(String(value)); setError(null); }}
                onCancel={() => { setEditing(null); setFieldError(""); }}
                onSave={() => saveField(mode, field)}
                editor={range
                    ? <input {...input} type="number" min={range[0]} max={range[1]} step={1}
                        onChange={event => change(event.target.value)}/>
                    : <select {...input} onChange={event => change(event.target.value)}>
                        {options.map(([option, key]) => <option id={`${id}-${option}`} key={option} value={option}>
                            {t(`matchmaking.${key}`)}
                        </option>)}
                    </select>}/>
            {active && fieldError && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">{fieldError}</p>}
            {active && field === "team_setup" && <p id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
                {t("matchmaking.teamHint")} {t("matchmaking.ruleScope")}
            </p>}
            {active && field === "game_rule" && <p id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
                {t(draft === "client_defined" ? "matchmaking.clientTrust" : "matchmaking.turnHelp")} {t("matchmaking.ruleScope")}
            </p>}
        </div>;
    }

    return <section id="game-matchmaking-modes" className="min-w-0 space-y-5" aria-labelledby="game-matchmaking-title">
        <div id="game-matchmaking-create" className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="game-matchmaking-title" className="text-lg font-semibold">{t("matchmaking.title")}</h2>
            {modes && <Button id="game-matchmaking-turn-preset" size="sm" type="button" disabled={creating || saving || !!editing}
                onClick={event => { if (event.detail < 2) void create(); }}>
                {t(creating ? "matchmaking.creating" : "matchmaking.createDuel")}
            </Button>}
        </div>
        {error && <p id="game-matchmaking-error" role="alert" className="text-sm text-destructive">{t(error)}</p>}
        {!modes && !error && <p id="game-matchmaking-loading" role="status" className="text-sm text-muted-foreground">{t("common.loading")}</p>}
        {modes?.length === 0 && <p id="game-matchmaking-empty" className="text-sm text-muted-foreground">{t("matchmaking.empty")}</p>}
        {modes && modes.length > 0 && <div id="game-matchmaking-mode-list" className="flex flex-wrap gap-2" aria-label={t("matchmaking.modes")}>
            {modes.map(mode => <Button id={`game-matchmaking-mode-${mode.mode_key}`} key={mode.mode_key} type="button" size="sm"
                className="h-auto max-w-full whitespace-normal break-all py-2" disabled={creating || saving || !!editing}
                aria-pressed={modeKey === mode.mode_key} variant={modeKey === mode.mode_key ? "default" : "outline"}
                onClick={() => choose(mode)} title={t("matchmaking.version", { version: mode.rules_version })}>{mode.mode_key}</Button>)}
        </div>}
        {selectedMode && <section id="game-matchmaking-format" className="rounded-lg border bg-muted/30 p-4"
            aria-labelledby="game-matchmaking-format-title">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h3 id="game-matchmaking-format-title" className="font-medium">{t("matchmaking.savedSummary")}</h3>
                <div id="game-matchmaking-access" className="ml-auto flex w-full flex-col gap-x-5 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
                    {switches.map(({ field, label }) => {
                        const id = `game-matchmaking-summary-${field}`;
                        return <div key={field} className="flex min-h-11 items-center justify-between gap-2">
                            <label htmlFor={id} className="cursor-pointer text-sm font-medium">{t(`matchmaking.${label}`)}</label>
                            <Switch id={id} checked={selectedMode[field]} disabled={creating || saving || !!editing}
                                onCheckedChange={checked => void persist(selectedMode, field, checked)}/>
                        </div>;
                    })}
                </div>
            </header>
            {!editing && fieldError && <p id="game-matchmaking-access-error" role="alert" className="mt-2 text-sm text-destructive">{fieldError}</p>}
            <div id="game-matchmaking-format-values" className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-5">
                <div id="game-matchmaking-mode-key-row" className="col-span-full border-b pb-3">
                    <div id="game-matchmaking-mode-key-label" className="flex items-center gap-2 text-sm text-muted-foreground">
                        {t("matchmaking.modeKey")}{lock("game-matchmaking-mode-key", "fixed")}
                    </div>
                    <div id="game-matchmaking-mode-key" className="mt-1 select-all break-all font-mono text-sm">{selectedMode.mode_key}</div>
                </div>
                {summaryFields.map(({ field, label }) => renderField(selectedMode, field, t(`matchmaking.${label}`)))}
            </div>
        </section>}
    </section>;
}
