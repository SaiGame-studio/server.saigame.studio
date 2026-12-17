"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CircleHelp, LockKeyhole, TriangleAlert } from "lucide-react";
import { InlineEditField } from "./InlineEditField";
import { GameMatchmakingScenarios } from "./GameMatchmakingScenarios";
import { GameMatchmakingPoolValues, type PoolValueField } from "./GameMatchmakingPoolValues";
import { GameMatchmakingCheckboxRow } from "./GameMatchmakingCheckboxRow";
import { CopyButton } from "@/components/CopyButton";
import { ApiError } from "@/lib/api-client";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { createTwoPlayerMode, deleteMatchmakingMode, listMatchmakingModes, saveMatchmakingMode, type MatchmakingMode } from "@/lib/game-matchmaking-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import { useToast } from "@/hooks/use-toast";

const switches = [
    { field: "enabled", label: "enabled" },
] as const;

// The server derives the deprecated public_enabled and private_enabled from the matching style.
const matchingStyles = [["pool", "stylePool"], ["room", "styleRoom"]] as const;

type Toggle = (typeof switches)[number]["field"];

const summaryFields = [
    { field: "player_count", label: "playerCount" },
    { field: "team_setup", label: "teamSetup" },
    { field: "team_count", label: "teamCount" },
    { field: "team_size", label: "teamSize" },
    { field: "max_party_size", label: "maxPartySize" },
    { field: "min_players_to_start", label: "minPlayersToStart" },
    { field: "game_rule", label: "rule" },
    { field: "match_controller", label: "matchController" },
    { field: "client_transport", label: "transport" },
    { field: "reconnect_grace_seconds", label: "reconnectGrace" },
    { field: "max_wait_seconds", label: "maxWait" },
] as const;

type Field = (typeof summaryFields)[number]["field"] | "mode_name" | "rules_version";

// Labels are small, muted and uppercase; values are larger and bold so the two never look alike.
// Every label row is 24 px tall, the size of a help button, so labels line up at the top.
const labelClass = "flex h-6 items-center text-xs font-medium uppercase tracking-wide text-muted-foreground";
// Values that cannot be edited are shown in grey instead of with a lock badge.
const readOnlyValueClass = "flex min-h-9 flex-wrap items-center gap-2 text-sm font-semibold tabular-nums text-muted-foreground";
// Applies the same styles to the label and value rendered inside InlineEditField.
const inlineLabelStyle = "[&_.inline-edit-field-label]:flex [&_.inline-edit-field-label]:h-6 [&_.inline-edit-field-label]:items-center " +
    "[&_.inline-edit-field-label]:text-xs [&_.inline-edit-field-label]:font-medium " +
    "[&_.inline-edit-field-label]:uppercase [&_.inline-edit-field-label]:tracking-wide " +
    "[&_.inline-edit-field-label]:text-muted-foreground [&_.inline-edit-field-value]:font-semibold";

// Must match maxModeNameLength in ss-go.
const maxModeNameLength = 64;

function cleanModeName(value: string) {
    return value.trim().replace(/\s+/g, " ");
}

// Must match domain.SeatConnectionTimeout in ss-go. Shown read-only: owners cannot change it.
const disconnectAfterSeconds = 15;

// Must match domain.AllowedReconnectGraceSeconds in ss-go: 5, 10, 15 or 20 minutes in seconds.
const reconnectWindows = [300, 600, 900, 1200];

// Photon and Netcode are listed in the connection dropdown but cannot be chosen yet.
const upcomingTransports = new Set(["photon", "netcode"]);

// Must match domain.AllowedMaxWaitSeconds in ss-go: unlimited (0), 1, 5, 10 or 30 minutes in seconds.
const searchLimits = [60, 300, 600, 1800, 0];

// Must match domain.AllowedPlayerCounts in ss-go; the server rejects any other value.
const playerCounts = [2, 4, 6, 8, 10, 12, 14, 16];

// Versus needs at least two equal teams, so its team count must divide the player count.
function versusTeamCounts(players: number) {
    return Array.from({ length: players - 1 }, (_, i) => i + 2).filter(count => players % count === 0);
}

function numberRange(mode: MatchmakingMode, field: Field): [number, number] | null {
    if (mode.client_transport === "http") {
        // HTTP matches start once this many players are ready, up to the player count.
        if (field === "min_players_to_start") return [1, mode.player_count ?? 2];
        // A party plays in one team: up to the team size in versus, otherwise up to the player count.
        if (field === "max_party_size") {
            const players = mode.player_count ?? 2;
            return [1, mode.team_setup === "versus" && mode.team_count > 0 ? players / mode.team_count : players];
        }
        return null;
    }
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
    const { toast } = useToast();
    const [modes, setModes] = useState<MatchmakingMode[] | null>(null);
    const [modeKey, setModeKey] = useState("");
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [editing, setEditing] = useState<Field | null>(null);
    const [draft, setDraft] = useState("");
    const [fieldError, setFieldError] = useState("");
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleted, setDeleted] = useState<string | null>(null);
    // The matching style waiting for the owner's confirmation before it is saved.
    const [pendingStyle, setPendingStyle] = useState<(typeof matchingStyles)[number] | null>(null);
    const createPending = useRef(false);
    const createNonce = useRef<string | null>(null);
    const [newModeOpen, setNewModeOpen] = useState(false);
    const [newModeName, setNewModeName] = useState("");
    const [newModeError, setNewModeError] = useState("");
    const lastCreate = useRef(0);
    const selectionKey = `game-matchmaking-mode-${gameId}`;
    const selectedMode = modes?.find(mode => mode.mode_key === modeKey);

    function choose(mode: MatchmakingMode) {
        setFieldError("");
        setDeleted(null);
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

    function openNewMode() {
        createNonce.current = null;
        setNewModeName("");
        setNewModeError("");
        setNewModeOpen(true);
    }

    async function create() {
        if (!modes || creating || createPending.current || Date.now() - lastCreate.current < 650) return;
        const name = cleanModeName(newModeName);
        if (!name || Array.from(name).length > maxModeNameLength) {
            setNewModeError(t("matchmaking.nameInvalid", { max: maxModeNameLength }));
            return;
        }
        createPending.current = true;
        setCreating(true);
        setError(null);
        setNewModeError("");
        try {
            // A retry after a failure reuses the nonce; the server also returns a mode just made under this name.
            createNonce.current ??= Array.from(crypto.getRandomValues(new Uint8Array(16)),
                byte => byte.toString(16).padStart(2, "0")).join("");
            const created = await createTwoPlayerMode(gameId, createNonce.current, name);
            createNonce.current = null;
            lastCreate.current = Date.now();
            setModes(current => [...(current ?? []).filter(item => item.mode_key !== created.mode_key), created]
                .sort((a, b) => a.mode_key.localeCompare(b.mode_key)));
            choose(created);
            setNewModeOpen(false);
        } catch {
            setNewModeError(t("matchmaking.createFailed"));
        } finally {
            createPending.current = false;
            setCreating(false);
        }
    }

    async function remove(mode: MatchmakingMode) {
        if (saving || creating || deleting) return;
        setDeleting(true);
        setError(null);
        setFieldError("");
        try {
            await deleteMatchmakingMode(gameId, mode.mode_key);
            const rest = (modes ?? []).filter(item => item.mode_key !== mode.mode_key);
            setModes(rest);
            sessionStorage.removeItem(selectionKey);
            setModeKey(rest[0]?.mode_key ?? "");
            setDeleted(mode.mode_key);
        } catch (err) {
            const code = err instanceof ApiError ? err.data?.message_code : undefined;
            // Delete errors are shown as a toast, so the card itself stays unchanged.
            toast({ variant: "destructive", title: t("matchmaking.delete"),
                description: t(code === "MATCHMAKING_MODE_IN_USE" ? "matchmaking.deleteInUse" : "matchmaking.deleteFailed") });
        } finally {
            setDeleting(false);
        }
    }

    async function saveField(mode: MatchmakingMode, field: Field) {
        if (saving || field !== editing || field === "rules_version") return false;
        if (field === "client_transport" && draft !== "http") return false;
        const previous = mode[field];
        if (field === "mode_name") {
            const name = cleanModeName(draft);
            if (!name || Array.from(name).length > maxModeNameLength) {
                setFieldError(t("matchmaking.nameInvalid", { max: maxModeNameLength }));
                return false;
            }
            if (name === previous) {
                setEditing(null);
                return true;
            }
            return persist(mode, field, name);
        }
        const range = numberRange(mode, field);
        if (range && (!/^\d+$/.test(draft) || Number(draft) < range[0] || Number(draft) > range[1])) {
            setFieldError(t("matchmaking.range", { min: range[0], max: range[1] }));
            return false;
        }
        const next = range || field === "player_count" || field === "team_count" || field === "reconnect_grace_seconds" ||
            field === "max_wait_seconds" ? Number(draft) : draft;
        if (next === previous) {
            setEditing(null);
            return true;
        }
        return persist(mode, field, next);
    }

    async function persist(mode: MatchmakingMode, field: Field | Toggle | PoolValueField | "matching_style" | "allow_room_code" | "leave_match_leaves_party" | "allow_join_in_progress",
        next: boolean | number | string | string[]) {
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
            if (field === "player_count") {
                // A room holds up to the player count; the start threshold cannot exceed it.
                const count = Number(next);
                const start = Math.min(updated.min_players_to_start, count);
                Object.assign(updated, { private_max_players: count, private_min_players: start, min_players_to_start: start });
            }
            if (field === "min_players_to_start" && updated.client_transport === "http") {
                updated.private_min_players = Number(next);
            }
            if (updated.client_transport === "http" && updated.team_setup === "versus" &&
                !versusTeamCounts(updated.player_count ?? 2).includes(updated.team_count)) {
                updated.team_count = 2;
            }
            // A smaller team or player count lowers the largest party, which must fit in one team.
            const partyLimit = numberRange(updated, "max_party_size");
            if (partyLimit && updated.max_party_size > partyLimit[1]) {
                updated.max_party_size = partyLimit[1];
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

    // Each help entry is [option key, title translation key, body translation key].
    const helpTopics = {
        matching_style: {
            note: "matchmaking.styleHelp.note",
            warning: "matchmaking.styleHelp.clientWarning",
            items: [["pool", "matchmaking.stylePool", "matchmaking.styleHelp.pool"],
                ["room", "matchmaking.styleRoom", "matchmaking.styleHelp.room"]],
        },
        team_setup: {
            note: "matchmaking.teamHelp.note",
            items: ["neutral", "coop", "versus"].map(key => [key, `matchmaking.teamHelp.${key}Title`, `matchmaking.teamHelp.${key}`]),
        },
        disconnect_after: {
            note: "matchmaking.disconnectHelp.note",
            items: ["requests", "fixed"].map(key => [key, `matchmaking.disconnectHelp.${key}Title`, `matchmaking.disconnectHelp.${key}`]),
        },
        match_controller: {
            note: "matchmaking.controllerHelp.note",
            items: [["system", "matchmaking.controllerSystem", "matchmaking.controllerHelp.system"],
                ["finish", "matchmaking.controllerHelp.finishTitle", "matchmaking.controllerHelp.finish"],
                ["lua_script", "matchmaking.controllerLua", "matchmaking.controllerHelp.lua"]],
        },
        reconnect_grace_seconds: {
            note: "matchmaking.reconnectHelp.note",
            items: ["lost", "window", "out"].map(key => [key, `matchmaking.reconnectHelp.${key}Title`, `matchmaking.reconnectHelp.${key}`]),
        },
        rules_version: {
            note: "matchmaking.versionHelp.note",
            items: ["save", "running", "readonly"].map(key => [key, `matchmaking.versionHelp.${key}Title`, `matchmaking.versionHelp.${key}`]),
        },
        room_code: {
            note: "matchmaking.roomCodeHelp.note",
            items: ["on", "off", "pool"].map(key => [key, `matchmaking.roomCodeHelp.${key}Title`, `matchmaking.roomCodeHelp.${key}`]),
        },
        max_wait_seconds: {
            note: "matchmaking.waitHelp.note",
            items: ["queue", "timeout", "unlimited"].map(key => [key, `matchmaking.waitHelp.${key}Title`, `matchmaking.waitHelp.${key}`]),
        },
        min_players_to_start: {
            note: "matchmaking.startHelp.note",
            items: ["private", "public", "match"].map(key => [key, `matchmaking.startHelp.${key}Title`, `matchmaking.startHelp.${key}`]),
        },
        max_party_size: {
            note: "matchmaking.maxPartyHelp.note",
            items: ["one", "more", "limit"].map(key => [key, `matchmaking.maxPartyHelp.${key}Title`, `matchmaking.maxPartyHelp.${key}`]),
        },
        team_size: {
            note: "matchmaking.teamPartyHelp.note",
            items: ["party", "team", "size"].map(key => [key, `matchmaking.teamPartyHelp.${key}Title`, `matchmaking.teamPartyHelp.${key}`]),
        },
        leave_party: {
            note: "matchmaking.leavePartyHelp.note",
            items: ["off", "on"].map(key => [key, `matchmaking.leavePartyHelp.${key}Title`, `matchmaking.leavePartyHelp.${key}`]),
        },
        join_in_progress: {
            note: "matchmaking.joinInProgressHelp.note",
            items: ["off", "pool", "room", "seats"].map(key => [key, `matchmaking.joinInProgressHelp.${key}Title`, `matchmaking.joinInProgressHelp.${key}`]),
        },
        regions: {
            note: "matchmaking.regionHelp.note",
            items: ["pick", "match", "realtime"].map(key => [key, `matchmaking.regionHelp.${key}Title`, `matchmaking.regionHelp.${key}`]),
        },
        build_groups: {
            note: "matchmaking.buildGroupHelp.note",
            items: ["pick", "match", "release"].map(key => [key, `matchmaking.buildGroupHelp.${key}Title`, `matchmaking.buildGroupHelp.${key}`]),
        },
        game_rule: {
            note: "matchmaking.ruleScope",
            items: [["turn_based", "matchmaking.turns", "matchmaking.turnHelp"],
                ["client_defined", "matchmaking.clientDefined", "matchmaking.clientTrust"]],
        },
    } as const;

    // The trigger defaults to a help icon; a text trigger opens the same panel from elsewhere.
    function fieldHelp(id: string, label: string, topic: keyof typeof helpTopics, trigger?: ReactNode) {
        const help = helpTopics[topic];
        const { note, items } = help;
        const warning = "warning" in help ? help.warning : null;
        return <Sheet>
            <SheetTrigger asChild>
                {trigger ?? <Button id={`${id}-help`} type="button" size="icon" variant="ghost" className="h-6 w-6 shrink-0"
                    aria-label={t("matchmaking.teamHelpOpen", { label })}>
                    <CircleHelp id={`${id}-help-icon`} className="h-4 w-4" aria-hidden="true"/>
                </Button>}
            </SheetTrigger>
            <SheetContent id={`${id}-help-panel`} side="right" className="w-full space-y-5 overflow-y-auto text-sm sm:max-w-md">
                <SheetHeader>
                    <SheetTitle id={`${id}-help-title`}>{label}</SheetTitle>
                    <SheetDescription id={`${id}-help-note`}>{t(note)}</SheetDescription>
                </SheetHeader>
                <dl id={`${id}-help-list`} className="space-y-4">
                    {items.map(([key, title, body]) => <div id={`${id}-help-${key}`} key={key}>
                        <dt className="font-medium">{t(title)}</dt>
                        <dd className="whitespace-pre-line text-muted-foreground">{t(body)}</dd>
                    </div>)}
                </dl>
                {/* Each line of the warning text is one bullet. */}
                {warning && <div id={`${id}-help-warning`} role="note"
                    className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-amber-200">
                    <TriangleAlert id={`${id}-help-warning-icon`} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true"/>
                    <ul id={`${id}-help-warning-list`} className="list-disc space-y-1 pl-4">
                        {t(warning).split("\n").map((line, i) => <li id={`${id}-help-warning-${i}`} key={i}>{line}</li>)}
                    </ul>
                </div>}
            </SheetContent>
        </Sheet>;
    }

    function searchLimitLabel(seconds: number) {
        return seconds === 0 ? t("matchmaking.unlimited") : t("matchmaking.minutesValue", { minutes: seconds / 60 });
    }

    // A lock icon marks a value that cannot be edited; screen readers hear "Read-only".
    function lock(id: string) {
        return <span id={`${id}-lock`} className="inline-flex items-center">
            <LockKeyhole id={`${id}-lock-icon`} className="h-3.5 w-3.5" aria-hidden="true"/>
            <span className="sr-only">{t("matchmaking.readOnly")}</span>
        </span>;
    }

    function renderDisconnectAfter() {
        const id = "game-matchmaking-summary-disconnect-after";
        return <div id={`${id}-row`} key="disconnect_after" className="min-w-0 space-y-2">
            <div id={`${id}-label-row`} className="flex items-center gap-1">
                <div id={`${id}-label`} className={labelClass}>{t("matchmaking.disconnectAfter")}</div>
                {fieldHelp(id, t("matchmaking.disconnectAfter"), "disconnect_after")}
            </div>
            <div id={id} className={readOnlyValueClass}>
                {t("matchmaking.secondsValue", { seconds: disconnectAfterSeconds })}
                {lock(id)}
            </div>
        </div>;
    }

    function renderField(mode: MatchmakingMode, field: Field, label: string) {
        const id = `game-matchmaking-summary-${field}`;
        const value = mode[field];
        // Rooms have no queue, so the search limit and the largest party only apply to pooling.
        if ((field === "max_wait_seconds" || field === "max_party_size") && mode.matching_style === "room") return null;
        if (field === "player_count" || field === "team_setup") {
            if (mode.client_transport !== "http" || value == null) return null;
        }
        // Team sizes follow the saved player count: co-op puts everyone on one team, versus splits them evenly.
        const players = mode.player_count ?? 2;
        const versusTeams = mode.team_setup === "versus" ? mode.team_count : 2;
        const teamSizes = { coopSize: players, versusTeams, versusSize: players / versusTeams };
        const teamChoice = field === "team_count" && mode.client_transport === "http" && mode.team_setup === "versus";
        const display = field === "team_setup" ? t(`matchmaking.${value}`, teamSizes)
            : field === "reconnect_grace_seconds" ? t("matchmaking.minutesValue", { minutes: (value as number) / 60 })
            : field === "max_wait_seconds" ? searchLimitLabel(value as number)
            : field === "client_transport" ? t("matchmaking.transportHttp")
            : field === "rules_version" ? `v${value}`
            : field === "match_controller" ? t(value === "lua_script" ? "matchmaking.controllerLua" : "matchmaking.controllerSystem")
            : mode.team_setup === "neutral" && (field === "team_count" || field === "team_size") ? "—"
            : typeof value === "boolean" ? t(value ? "matchmaking.on" : "matchmaking.off") : value;
        const range = numberRange(mode, field);
        const fixed = field === "rules_version" ||
            (typeof value === "number" && field !== "player_count" && field !== "reconnect_grace_seconds" && field !== "max_wait_seconds" && !teamChoice && (!range || range[0] >= range[1]));
        if (fixed) {
            return <div id={`${id}-row`} key={field} className="min-w-0 space-y-2">
                {field === "rules_version" || field === "team_size" || field === "max_party_size"
                    ? <div id={`${id}-label-row`} className="flex items-center gap-1">
                        <div id={`${id}-label`} className={labelClass}>{label}</div>
                        {fieldHelp(id, field === "team_size" ? t("matchmaking.teamVsParty") : label, field)}
                    </div>
                    : <div id={`${id}-label`} className={labelClass}>{label}</div>}
                <div id={id} className={readOnlyValueClass}>{display}{lock(id)}</div>
            </div>;
        }
        const active = editing === field;
        const options = field === "player_count" ? playerCounts.map(count => [String(count), String(count)])
            : teamChoice ? versusTeamCounts(players).map(count => [String(count), String(count)])
            : field === "reconnect_grace_seconds" ? reconnectWindows.map(seconds => [String(seconds), String(seconds / 60)])
            : field === "max_wait_seconds" ? searchLimits.map(seconds => [String(seconds), String(seconds)])
            : field === "match_controller" ? [["system", "controllerSystem"], ["lua_script", "controllerLua"]]
            // Photon and Netcode are listed but coming soon.
            : field === "client_transport" ? [["http", "transportHttp"], ["photon", "transportPhoton"], ["netcode", "transportNetcode"]]
            : field === "team_setup"
            ? [["neutral", "neutral"], ["coop", "coop"], ["versus", "versus"]]
            : [["turn_based", "turns"], ["client_defined", "clientDefined"]];
        const input = {
            id: `${id}-input`, "aria-label": label, value: draft, disabled: saving, autoFocus: true,
            className: "h-9 w-auto max-w-full rounded-md border border-input bg-background px-2 text-sm",
            "aria-invalid": !!fieldError, "aria-describedby": fieldError ? `${id}-error` : undefined,
        };
        function change(value: string) {
            setDraft(value);
            setFieldError("");
        }
        // The editor keeps the cell's width and sizes its control to the value instead of filling the row.
        return <div id={`${id}-row`} key={field} className={`min-w-0 [&_.inline-edit-field-editor-inputs]:flex-initial ${editing && !active ? "[&_.inline-edit-field-view_button]:invisible" : ""}`}>
            <InlineEditField id={id} label={label} display={display}
                labelAddon={field === "team_setup" || field === "game_rule" || field === "match_controller" || field === "max_wait_seconds" || field === "max_party_size" ||
                    ((field === "min_players_to_start" || field === "reconnect_grace_seconds") && mode.client_transport === "http")
                    ? fieldHelp(id, label, field) : undefined} disabled={creating || saving || !!editing}
                onEdit={() => { setEditing(field); change(String(value)); setError(null); }}
                onCancel={() => { setEditing(null); setFieldError(""); }}
                onSave={() => saveField(mode, field)}
                editor={field === "mode_name"
                    ? <input {...input} type="text" maxLength={maxModeNameLength}
                        style={{ width: `calc(${Math.min(Math.max(draft.length, 12), 40)}ch + 1.5rem)` }}
                        onChange={event => change(event.target.value)}/>
                    : range
                    ? <input {...input} type="number" min={range[0]} max={range[1]} step={1}
                        style={{ width: `calc(${String(range[1]).length}ch + 2.5rem)` }}
                        onChange={event => change(event.target.value)}/>
                    : <select {...input} onChange={event => change(event.target.value)}>
                        {options.map(([option, key]) => <option id={`${id}-${option}`} key={option} value={option} disabled={upcomingTransports.has(option)}>
                            {field === "player_count" || teamChoice ? key
                                : field === "reconnect_grace_seconds" ? t("matchmaking.minutesValue", { minutes: key })
                                : field === "max_wait_seconds" ? searchLimitLabel(Number(key))
                                : upcomingTransports.has(option) ? `${t(`matchmaking.${key}`)} (${t("matchmaking.comingSoon")})`
                                : t(`matchmaking.${key}`, teamSizes)}
                        </option>)}
                    </select>}/>
            {active && fieldError && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">{fieldError}</p>}
        </div>;
    }

    return <section id="game-matchmaking-modes" className="min-w-0 space-y-5" aria-labelledby="game-matchmaking-title">
        <h2 id="game-matchmaking-title" className="text-lg font-semibold">{t("matchmaking.title")}</h2>
        {error && <p id="game-matchmaking-error" role="alert" className="text-sm text-destructive">{t(error)}</p>}
        {deleted && <p id="game-matchmaking-deleted" role="status" className="text-sm">{t("matchmaking.deleted", { mode: deleted })}</p>}
        {!modes && !error && <p id="game-matchmaking-loading" role="status" className="text-sm text-muted-foreground">{t("common.loading")}</p>}
        {modes && <div id="game-matchmaking-create" className="flex flex-wrap items-start justify-between gap-3">
            {modes.length === 0
                ? <p id="game-matchmaking-empty" className="self-center text-sm text-muted-foreground">{t("matchmaking.empty")}</p>
                : <div id="game-matchmaking-mode-list" className="flex min-w-0 flex-1 flex-wrap gap-2" aria-label={t("matchmaking.modes")}>
                    {modes.map(mode => <Button id={`game-matchmaking-mode-${mode.mode_key}`} key={mode.mode_key} type="button" size="sm"
                        className="h-auto max-w-full whitespace-normal break-all py-2" disabled={creating || saving || !!editing}
                        aria-pressed={modeKey === mode.mode_key} variant={modeKey === mode.mode_key ? "default" : "outline"}
                        onClick={() => choose(mode)} title={`${mode.mode_key} · ${t("matchmaking.version", { version: mode.rules_version })}`}>
                        {mode.mode_name || mode.mode_key}</Button>)}
                </div>}
            <Button id="game-matchmaking-turn-preset" size="sm" type="button" className="ml-auto shrink-0" disabled={creating || saving || !!editing}
                onClick={openNewMode}>
                {t("matchmaking.createDuel")}
            </Button>
        </div>}
        <Dialog open={newModeOpen} onOpenChange={open => { if (!creating) setNewModeOpen(open); }}>
            <DialogContent id="game-matchmaking-new-mode-dialog" className="sm:max-w-md">
                <form id="game-matchmaking-new-mode-form" className="space-y-4" onSubmit={event => { event.preventDefault(); void create(); }}>
                    <DialogHeader>
                        <DialogTitle id="game-matchmaking-new-mode-title">{t("matchmaking.newModeTitle")}</DialogTitle>
                        <DialogDescription id="game-matchmaking-new-mode-description">{t("matchmaking.newModeDescription")}</DialogDescription>
                    </DialogHeader>
                    <div id="game-matchmaking-new-mode-field" className="space-y-2">
                        <label id="game-matchmaking-new-mode-label" htmlFor="game-matchmaking-new-mode-name" className="text-sm font-medium">
                            {t("matchmaking.modeName")}
                        </label>
                        <Input id="game-matchmaking-new-mode-name" value={newModeName} maxLength={maxModeNameLength} autoFocus
                            placeholder={t("matchmaking.namePlaceholder")} disabled={creating}
                            aria-invalid={!!newModeError} aria-describedby={newModeError ? "game-matchmaking-new-mode-error" : undefined}
                            onChange={event => { setNewModeName(event.target.value); setNewModeError(""); }}/>
                        {newModeError && <p id="game-matchmaking-new-mode-error" role="alert" className="text-sm text-destructive">{newModeError}</p>}
                    </div>
                    <DialogFooter>
                        <Button id="game-matchmaking-new-mode-cancel" type="button" variant="outline" disabled={creating}
                            onClick={() => setNewModeOpen(false)}>{t("common.cancel")}</Button>
                        <Button id="game-matchmaking-new-mode-submit" type="submit" disabled={creating || !cleanModeName(newModeName)}>
                            {t(creating ? "matchmaking.creating" : "matchmaking.create")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
        {selectedMode && <section id="game-matchmaking-format" className={`rounded-lg border bg-muted/30 p-4 ${inlineLabelStyle}`}
            aria-label={selectedMode.mode_name || selectedMode.mode_key}>
            {!editing && fieldError && <p id="game-matchmaking-access-error" role="alert" className="mt-2 text-sm text-destructive">{fieldError}</p>}
            <div id="game-matchmaking-format-values" className="grid grid-cols-2 items-start gap-x-4 gap-y-4 lg:grid-cols-5">
                <div id="game-matchmaking-mode-identity" className="col-span-full grid items-start gap-4 border-b pb-3 sm:grid-cols-2 lg:grid-cols-5">
                    {renderField(selectedMode, "mode_name", t("matchmaking.modeName"))}
                    <div id="game-matchmaking-mode-key-row" className="min-w-0 space-y-2">
                        <div id="game-matchmaking-mode-key-label" className={labelClass}>{t("matchmaking.modeKey")}</div>
                        <div id="game-matchmaking-mode-key" className={readOnlyValueClass}>
                            <span className="select-all break-all font-mono">{selectedMode.mode_key}</span>
                            <CopyButton id="game-matchmaking-mode-key-copy" className="ml-0" text={selectedMode.mode_key} label={t("matchmaking.copyModeKey")}/>
                            {lock("game-matchmaking-mode-key")}
                        </div>
                    </div>
                    {renderField(selectedMode, "rules_version", t("matchmaking.rulesVersion"))}
                    {switches.map(({ field, label }) => {
                        const id = `game-matchmaking-summary-${field}`;
                        return <div id={`${id}-row`} key={field} className="min-w-0 space-y-2">
                            <label htmlFor={id} className={`cursor-pointer ${labelClass}`}>{t(`matchmaking.${label}`)}</label>
                            <div className="flex min-h-9 items-center">
                                <Switch id={id} checked={selectedMode[field]} disabled={creating || saving || !!editing}
                                    onCheckedChange={checked => void persist(selectedMode, field, checked)}/>
                            </div>
                        </div>;
                    })}
                    <div id="game-matchmaking-style-row" className="min-w-0 space-y-2">
                        <div id="game-matchmaking-style-label-row" className="flex items-center gap-1">
                            <span id="game-matchmaking-style-label" className={labelClass}>{t("matchmaking.matchingStyle")}</span>
                            {fieldHelp("game-matchmaking-style", t("matchmaking.matchingStyle"), "matching_style")}
                        </div>
                        <div id="game-matchmaking-style" role="radiogroup" aria-labelledby="game-matchmaking-style-label"
                            className="inline-flex h-8 items-center rounded-md border border-input p-0.5">
                            {matchingStyles.map(([style, key]) => {
                                const active = (selectedMode.matching_style ?? "pool") === style;
                                return <Button id={`game-matchmaking-style-${style}`} key={style} type="button" size="sm" role="radio"
                                    aria-checked={active} variant={active ? "default" : "ghost"} className="h-6 rounded-sm px-2.5 text-xs"
                                    disabled={creating || saving || deleting || !!editing}
                                    onClick={() => { if (!active) setPendingStyle([style, key]); }}>
                                    {t(`matchmaking.${key}`)}
                                </Button>;
                            })}
                        </div>
                    </div>
                </div>
                {summaryFields.map(({ field, label }) => field === "reconnect_grace_seconds" && selectedMode.client_transport === "http"
                    ? [renderDisconnectAfter(), renderField(selectedMode, field, t(`matchmaking.${label}`))]
                    : renderField(selectedMode, field, t(`matchmaking.${label}`)))}
                {/* Only the pool queue matches by region and build group; rooms are joined directly. */}
                {selectedMode.matching_style !== "room" && <GameMatchmakingPoolValues mode={selectedMode}
                    disabled={creating || saving || deleting || !!editing}
                    save={(field, values) => persist(selectedMode, field, values)} help={(id, label, field) => fieldHelp(id, label, field)}/>}
                <GameMatchmakingCheckboxRow id="game-matchmaking-leave-party" label={t("matchmaking.leaveParty")}
                    option={t("matchmaking.leavePartyOption")} checked={selectedMode.leave_match_leaves_party ?? false}
                    help={fieldHelp("game-matchmaking-leave-party", t("matchmaking.leaveParty"), "leave_party")}
                    disabled={creating || saving || deleting || !!editing}
                    onChange={checked => void persist(selectedMode, "leave_match_leaves_party", checked)}/>
                <GameMatchmakingCheckboxRow id="game-matchmaking-join-in-progress" label={t("matchmaking.joinInProgress")}
                    option={t("matchmaking.joinInProgressOption")} checked={selectedMode.allow_join_in_progress ?? false}
                    help={fieldHelp("game-matchmaking-join-in-progress", t("matchmaking.joinInProgress"), "join_in_progress")}
                    disabled={creating || saving || deleting || !!editing}
                    onChange={checked => void persist(selectedMode, "allow_join_in_progress", checked)}/>
                {/* Room codes only exist for rooms; the option is the last setting of a room-style mode. */}
                {selectedMode.matching_style === "room" && <div id="game-matchmaking-room-code-row" className="min-w-0 space-y-2">
                    <div id="game-matchmaking-room-code-label-row" className="flex items-center gap-1">
                        <span id="game-matchmaking-room-code-label" className={labelClass}>{t("matchmaking.roomCode")}</span>
                        {fieldHelp("game-matchmaking-room-code", t("matchmaking.roomCode"), "room_code")}
                    </div>
                    <div id="game-matchmaking-room-code-control" className="flex min-h-9 items-center gap-2">
                        <Checkbox id="game-matchmaking-room-code" checked={selectedMode.allow_room_code ?? true}
                            disabled={creating || saving || deleting || !!editing}
                            onCheckedChange={checked => void persist(selectedMode, "allow_room_code", checked === true)}/>
                        <label id="game-matchmaking-room-code-text" htmlFor="game-matchmaking-room-code" className="cursor-pointer text-sm font-semibold">
                            {t("matchmaking.allowRoomCode")}
                        </label>
                    </div>
                </div>}
            </div>
            <AlertDialog open={!!pendingStyle} onOpenChange={open => { if (!open) setPendingStyle(null); }}>
                <AlertDialogContent id="game-matchmaking-style-dialog">
                    <AlertDialogHeader>
                        <AlertDialogTitle id="game-matchmaking-style-dialog-title">
                            {pendingStyle && t("matchmaking.styleConfirmTitle", { style: t(`matchmaking.${pendingStyle[1]}`) })}
                        </AlertDialogTitle>
                        <AlertDialogDescription id="game-matchmaking-style-dialog-description">
                            {pendingStyle && t("matchmaking.styleConfirm", { mode: selectedMode.mode_key, style: t(`matchmaking.${pendingStyle[1]}`) })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel id="game-matchmaking-style-dialog-cancel">{t("common.cancel")}</AlertDialogCancel>
                        <AlertDialogAction id="game-matchmaking-style-dialog-confirm"
                            onClick={() => { if (pendingStyle) void persist(selectedMode, "matching_style", pendingStyle[0]); }}>
                            {t("matchmaking.styleConfirmAction")}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <div id="game-matchmaking-actions" className="mt-5 flex items-center justify-between gap-4 border-t pt-4">
                {fieldHelp("game-matchmaking-team-vs-party", t("matchmaking.teamVsParty"), "team_size",
                    <button id="game-matchmaking-team-vs-party-trigger" type="button" className="text-sm font-medium text-blue-400 hover:underline">
                        {t("matchmaking.teamVsParty")}
                    </button>)}
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button id="game-matchmaking-delete" type="button" size="sm" variant="destructive" disabled={creating || saving || deleting || !!editing}>
                            {t(deleting ? "matchmaking.deleting" : "matchmaking.delete")}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent id="game-matchmaking-delete-dialog">
                        <AlertDialogHeader>
                            <AlertDialogTitle id="game-matchmaking-delete-title">{t("matchmaking.delete")}</AlertDialogTitle>
                            <AlertDialogDescription id="game-matchmaking-delete-description">
                                {t("matchmaking.deleteConfirm", { mode: selectedMode.mode_key })}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel id="game-matchmaking-delete-cancel">{t("common.cancel")}</AlertDialogCancel>
                            <AlertDialogAction id="game-matchmaking-delete-confirm" onClick={() => void remove(selectedMode)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                {t("matchmaking.delete")}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </section>}
        {selectedMode && <GameMatchmakingScenarios mode={selectedMode}/>}
    </section>;
}
