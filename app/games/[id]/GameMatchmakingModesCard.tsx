"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api-client";
import {
    createTurnDuel, deleteMatchmakingMode, listMatchmakingModes, ROOM_SETTING_KEYS, saveMatchmakingMode,
    type MatchmakingMode, type MatchmakingModeSettings, type RoomSettingKey,
} from "@/lib/game-matchmaking-api";
import { useTranslation } from "@/lib/i18n/use-translation";

const defaults: MatchmakingModeSettings = {
    game_rule: "external", client_transport: "http",
    enabled: false, private_enabled: true, public_enabled: false, team_count: 2, team_size: 4,
    min_party_size: 1, max_party_size: 4, solo_fill: true, private_min_players: 1, private_max_players: 8,
    allow_short_handed: false, min_players_to_start: 8, reconnect_grace_seconds: 120, max_wait_seconds: 180,
    regions: ["default"], build_groups: ["default"], player_room_settings_enabled: false, player_overridable: [],
};

type BooleanField = { [K in keyof MatchmakingModeSettings]: MatchmakingModeSettings[K] extends boolean ? K : never }[keyof MatchmakingModeSettings];
type NumberField = { [K in keyof MatchmakingModeSettings]: MatchmakingModeSettings[K] extends number ? K : never }[keyof MatchmakingModeSettings];

const switches: { field: BooleanField; label: string }[] = [
    { field: "enabled", label: "enabled" },
    { field: "private_enabled", label: "privateEnabled" },
    { field: "public_enabled", label: "publicEnabled" },
    { field: "solo_fill", label: "soloFill" },
    { field: "allow_short_handed", label: "allowShortHanded" },
    { field: "player_room_settings_enabled", label: "playerRoomSettings" },
];

const numbers: { field: NumberField; label: string; min: number; max: number }[] = [
    { field: "team_count", label: "teamCount", min: 1, max: 4 },
    { field: "team_size", label: "teamSize", min: 1, max: 8 },
    { field: "min_party_size", label: "minPartySize", min: 1, max: 8 },
    { field: "max_party_size", label: "maxPartySize", min: 1, max: 8 },
    { field: "private_min_players", label: "privateMinPlayers", min: 1, max: 32 },
    { field: "private_max_players", label: "privateMaxPlayers", min: 1, max: 32 },
    { field: "min_players_to_start", label: "minPlayersToStart", min: 1, max: 32 },
    { field: "reconnect_grace_seconds", label: "reconnectGrace", min: 0, max: 600 },
    { field: "max_wait_seconds", label: "maxWait", min: 30, max: 600 },
];

function settingsOf(mode: MatchmakingMode): MatchmakingModeSettings {
    const { mode_key: _key, rules_version: _version, created_at: _created, ...settings } = mode;
    return { ...settings, player_overridable: settings.player_overridable ?? [] };
}

type NumberText = Record<NumberField, string>;

const textOf = (settings: MatchmakingModeSettings) =>
    Object.fromEntries(numbers.map(({ field }) => [field, String(settings[field])])) as NumberText;

const splitList = (value: string) => value.split(",").map(item => item.trim()).filter(Boolean);

export function GameMatchmakingModesCard({ gameId }: { gameId: string }) {
    const { t } = useTranslation();
    const [modes, setModes] = useState<MatchmakingMode[] | null>(null);
    const [modeKey, setModeKey] = useState("");
    const [form, setForm] = useState<MatchmakingModeSettings>(defaults);
    const [numberText, setNumberText] = useState<NumberText>(() => textOf(defaults));
    const [regions, setRegions] = useState(defaults.regions.join(", "));
    const [buildGroups, setBuildGroups] = useState(defaults.build_groups.join(", "));
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);

    const [deleted, setDeleted] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [creating, setCreating] = useState(false);
    const createPending = useRef(false);
    const createNonce = useRef<string | null>(null);
    const lastCreate = useRef(0);
    const [dirty, setDirty] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const duel = form.game_rule === "turn_based";
    const selectionKey = `game-matchmaking-mode-${gameId}`;

    function choose(mode: MatchmakingMode) {
        if (mode.mode_key === modeKey || saving) return;
        if (dirty && !window.confirm(t("matchmaking.discard"))) return;
        edit(mode);
        sessionStorage.setItem(selectionKey, mode.mode_key);
    }

    function edit(mode: MatchmakingMode | null) {
        const next = mode ? settingsOf(mode) : defaults;
        setModeKey(mode?.mode_key ?? "");
        setDirty(false);
        setForm(next);
        setNumberText(textOf(next));
        setRegions(next.regions.join(", "));
        setBuildGroups(next.build_groups.join(", "));
        setError(null);
        setSaved(null);
        setDeleted(null);
    }

    useEffect(() => {
        let active = true;
        setLoadFailed(false);
        setModes(null);
        edit(null);
        listMatchmakingModes(gameId)
            .then(value => {
                if (!active) return;
                setModes(value);
                const lastKey = sessionStorage.getItem(selectionKey);
                edit(value.find(mode => mode.mode_key === lastKey) ?? value[0] ?? null);
            })
            .catch(() => { if (active) setLoadFailed(true); });
        return () => { active = false; };
    }, [gameId, selectionKey]);

    function toggleOverridable(key: RoomSettingKey, checked: boolean) {
        setDirty(true);
        setSaved(null);
        setForm(current => ({
            ...current,
            player_overridable: checked
                ? [...current.player_overridable, key]
                : current.player_overridable.filter(item => item !== key),
        }));
    }

    function showSaved(mode: MatchmakingMode) {
        setModes(current => [...(current ?? []).filter(item => item.mode_key !== mode.mode_key), mode]
            .sort((a, b) => a.mode_key.localeCompare(b.mode_key)));
        edit(mode);
        sessionStorage.setItem(selectionKey, mode.mode_key);
        setSaved(mode.rules_version);
    }

    async function create() {
        if (!modes || saving || createPending.current || Date.now() - lastCreate.current < 650) return;
        if (dirty && !window.confirm(t("matchmaking.discard"))) return;
        createPending.current = true;
        setCreating(true);
        setSaving(true);
        setSaved(null);
        setError(null);
        try {
            createNonce.current ??= Array.from(crypto.getRandomValues(new Uint8Array(16)),
                byte => byte.toString(16).padStart(2, "0")).join("");
            const created = await createTurnDuel(gameId, createNonce.current);
            createNonce.current = null;
            lastCreate.current = Date.now();
            showSaved(created);
        } catch {
            setError(t("matchmaking.createFailed"));
        } finally {
            createPending.current = false;
            setCreating(false);
            setSaving(false);
        }
    }

    async function remove() {
        if (!modeKey || saving || !window.confirm(t("matchmaking.deleteConfirm", { mode: modeKey }))) return;
        const key = modeKey;
        setSaving(true);
        setDeleting(true);
        setError(null);
        setSaved(null);
        try {
            await deleteMatchmakingMode(gameId, key);
            const rest = (modes ?? []).filter(item => item.mode_key !== key);
            setModes(rest);
            sessionStorage.removeItem(selectionKey);
            edit(rest[0] ?? null);
            setDeleted(key);
        } catch (err) {
            const code = err instanceof ApiError ? err.data?.message_code : undefined;
            setError(t(code === "MATCHMAKING_MODE_IN_USE" ? "matchmaking.deleteInUse" : "matchmaking.deleteFailed"));
        } finally {
            setDeleting(false);
            setSaving(false);
        }
    }

    async function save() {
        if (!modeKey || saving) return;
        setSaved(null);
        if (duel && form.enabled && !form.public_enabled && !form.private_enabled) {
            setError(t("matchmaking.duelAccess"));
            return;
        }
        const pools = [splitList(regions), splitList(buildGroups)];
        if (duel && pools.some(values => !values.length || values.length > 20 || new Set(values).size !== values.length ||
            values.some(value => !/^[a-z0-9_.-]{1,32}$/.test(value)))) {
            setError(t("matchmaking.invalidPools"));
            return;
        }
        const parsed = { ...form };
        for (const { field, label } of numbers) {
            const text = numberText[field].trim();
            if (!/^\d+$/.test(text)) {
                setError(t("matchmaking.invalidNumber", { field: t(`matchmaking.${label}`) }));
                return;
            }
            parsed[field] = Number(text);
        }
        setError(null);
        setSaving(true);
        try {
            const mode = await saveMatchmakingMode(gameId, modeKey, { ...parsed, regions: splitList(regions), build_groups: splitList(buildGroups) });
            showSaved(mode);
        } catch (err) {
            const code = err instanceof ApiError ? err.data?.message_code : undefined;
            if (code === "MATCHMAKING_MODE_INVALID") setError(t("matchmaking.invalid", { rule: err instanceof ApiError ? err.data?.message ?? "" : "" }));
            else if (code === "MATCHMAKING_MODE_CONFLICT") setError(t("matchmaking.conflict"));
            else setError(t("matchmaking.saveFailed"));
        } finally {
            setSaving(false);
        }
    }

    const rowClass = "flex flex-col gap-3 border-b border-border/50 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8";
    return <section id="game-matchmaking-modes" className="space-y-6" aria-labelledby="game-matchmaking-title">
        <h2 id="game-matchmaking-title" className="text-lg font-semibold">{t("matchmaking.title")}</h2>
        {error && <p id="game-matchmaking-error" role="alert" className="text-sm text-destructive">{error}</p>}
        {saved !== null && <p id="game-matchmaking-saved" role="status" className="text-sm text-foreground">{t("matchmaking.saved", { version: saved })}</p>}
        {deleted && <p id="game-matchmaking-deleted" role="status" className="text-sm text-foreground">{t("matchmaking.deleted", { mode: deleted })}</p>}
        {loadFailed && <p id="game-matchmaking-load-error" role="alert" className="text-sm text-destructive">{t("matchmaking.loadFailed")}</p>}
        {!modes && !loadFailed && <p id="game-matchmaking-loading" role="status" className="text-sm text-muted-foreground">{t("common.loading")}</p>}
        {modes && <div id="game-matchmaking-create" className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div id="game-matchmaking-create-copy" className="space-y-1">
                {modes.length === 0 && <h3 id="game-matchmaking-empty" className="font-medium">{t("matchmaking.empty")}</h3>}
                <p id="game-matchmaking-create-hint" className="max-w-xl text-sm text-muted-foreground">
                    {t(modes.length ? "matchmaking.variantHint" : "matchmaking.createHint")}
                </p>
            </div>
            <Button id="game-matchmaking-turn-preset" className="shrink-0" type="button" disabled={saving}
                onClick={event => { if (event.detail < 2) void create(); }}>
                {t(creating ? "matchmaking.creating" : "matchmaking.createDuel")}
            </Button>
        </div>}
        {modes && modes.length > 0 && <div id="game-matchmaking-mode-list" className="flex flex-wrap gap-2" aria-label={t("matchmaking.modes")}>
            {modes.map(mode => <Button id={`game-matchmaking-mode-${mode.mode_key}`} key={mode.mode_key} type="button" size="sm"
                disabled={saving} aria-pressed={modeKey === mode.mode_key} variant={modeKey === mode.mode_key ? "default" : "outline"}
                onClick={() => choose(mode)} title={t("matchmaking.version", { version: mode.rules_version })}>{mode.mode_key}</Button>)}
        </div>}
        {modes && modeKey && <form id="game-matchmaking-form" onChange={() => { setDirty(true); setSaved(null); }} onSubmit={event => { event.preventDefault(); void save(); }}>
            <div id="game-matchmaking-mode-key-row" className={rowClass}>
                <Label id="game-matchmaking-mode-key-label" htmlFor="game-matchmaking-mode-key">{t("matchmaking.modeKey")}</Label>
                <Input id="game-matchmaking-mode-key" readOnly className="w-full font-mono sm:w-80" value={modeKey} onFocus={event => event.currentTarget.select()}/>
            </div>
            <div id="game-matchmaking-rules" className={rowClass}>
                <span id="game-matchmaking-rule-label">{t("matchmaking.rule")}</span>
                <span id="game-matchmaking-rule-value" className="font-medium">{t(duel ? "matchmaking.duel" : "matchmaking.external")}</span>
            </div>
            <div id="game-matchmaking-transport" className={rowClass}>
                <span id="game-matchmaking-transport-label">{t("matchmaking.transport")}</span>
                <span id="game-matchmaking-transport-value" className="text-sm text-muted-foreground">{t("matchmaking.http")}</span>
            </div>
            {duel && <p id="game-matchmaking-duel-description" className="text-sm leading-6 text-muted-foreground">
                {t("matchmaking.duelDescription")}
            </p>}
            {switches.filter(({ field }) => !duel || ["enabled", "public_enabled", "private_enabled"].includes(field)).map(({ field, label }) => <div id={`game-matchmaking-${field}-row`} key={field} className="flex items-center justify-between gap-4 border-b border-border/50 py-4">
                <Label id={`game-matchmaking-${field}-label`} htmlFor={`game-matchmaking-${field}`}>{t(`matchmaking.${label}`)}</Label>
                <Switch id={`game-matchmaking-${field}`} className="shrink-0" checked={form[field]} disabled={saving}
                    onCheckedChange={checked => { setDirty(true); setSaved(null); setForm(current => ({
                        ...current, [field]: checked,
                        ...(field === "player_room_settings_enabled" && !checked ? { player_overridable: [] } : {}),
                    })); }}/>
            </div>)}
            {numbers.filter(({ field }) => !duel || field === "max_wait_seconds").map(({ field, label, min, max }) => <div id={`game-matchmaking-${field}-row`} key={field} className={rowClass}>
                <Label id={`game-matchmaking-${field}-label`} htmlFor={`game-matchmaking-${field}`}>{t(`matchmaking.${label}`)}</Label>
                <Input id={`game-matchmaking-${field}`} className="w-full sm:w-32" type="number" min={min} max={max} value={numberText[field]} disabled={saving}
                    onChange={event => setNumberText(current => ({ ...current, [field]: event.target.value }))}/>
            </div>)}
            <div id="game-matchmaking-regions-row" className={rowClass}>
                <Label id="game-matchmaking-regions-label" htmlFor="game-matchmaking-regions">{t("matchmaking.regions")}</Label>
                <Input id="game-matchmaking-regions" className="w-full sm:w-72" autoCapitalize="none" spellCheck={false}
                    value={regions} disabled={saving} onChange={event => setRegions(event.target.value)}/>
            </div>
            <div id="game-matchmaking-build-groups-row" className={rowClass}>
                <Label id="game-matchmaking-build-groups-label" htmlFor="game-matchmaking-build-groups">{t("matchmaking.buildGroups")}</Label>
                <Input id="game-matchmaking-build-groups" className="w-full sm:w-72" autoCapitalize="none" spellCheck={false}
                    value={buildGroups} disabled={saving} onChange={event => setBuildGroups(event.target.value)}/>
            </div>
            {!duel && form.player_room_settings_enabled && <fieldset id="game-matchmaking-overridable" className="border-b border-border/50 py-4">
                <legend id="game-matchmaking-overridable-legend" className="mb-3 text-sm font-medium">{t("matchmaking.playerOverridable")}</legend>
                {ROOM_SETTING_KEYS.map(key => <div id={`game-matchmaking-overridable-${key}-row`} key={key} className="flex items-center justify-between gap-4 py-2">
                    <Label id={`game-matchmaking-overridable-${key}-label`} htmlFor={`game-matchmaking-overridable-${key}`}>{t(`matchmaking.setting_${key}`)}</Label>
                    <Switch id={`game-matchmaking-overridable-${key}`} className="shrink-0" checked={form.player_overridable.includes(key)} disabled={saving}
                        onCheckedChange={checked => toggleOverridable(key, checked)}/>
                </div>)}
            </fieldset>}
            <div id="game-matchmaking-actions" className="mt-5 flex flex-wrap gap-3">
                <Button id="game-matchmaking-save" type="submit" disabled={saving}>{t("common.save")}</Button>
                <Button id="game-matchmaking-delete" type="button" variant="destructive" disabled={saving} onClick={() => void remove()}>
                    {t(deleting ? "matchmaking.deleting" : "matchmaking.delete")}
                </Button>
            </div>
        </form>}
    </section>;
}
