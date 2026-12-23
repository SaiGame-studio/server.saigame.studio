"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/CopyButton";
import { listMatchmakingActivity, type ActivityItemByList, type ActivityList, type FinishedMatch, type LiveMatch, type LiveRoom, type QueuedSearch } from "@/lib/game-matchmaking-activity-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import { MatchEventsPanel } from "./MatchEventsPanel";

interface Column<T> {
    key: string;
    cell: (item: T, ctx: CellContext) => ReactNode;
}

interface CellContext {
    tr: (key: string) => string;
    t: (key: string) => string;
    time: (value: string) => string;
}

const idCell = (elementId: string, id: string) => <span id={elementId} className="inline-flex items-center gap-1 font-mono text-xs">{id}<CopyButton id={`${elementId}-copy`} text={id}/></span>;
const yesNo = (value: boolean, { t }: CellContext) => value ? t("common.yes") : t("common.no");

const searchColumns: Column<QueuedSearch>[] = [
    { key: "queuedAt", cell: (s, c) => c.time(s.queued_at) },
    { key: "mode", cell: (s) => `${s.mode_key} v${s.rules_version}` },
    { key: "partySize", cell: (s) => s.party_size },
    { key: "profiles", cell: (s) => <div id={`game-matchmaking-activity-search-profiles-${s.ticket_id}`} className="flex flex-col gap-1">{s.profile_ids.map((id) => <span id={`game-matchmaking-activity-search-profile-${s.ticket_id}-${id}`} key={id}>{idCell(`game-matchmaking-activity-search-profile-id-${s.ticket_id}-${id}`, id)}</span>)}</div> },
    { key: "region", cell: (s) => `${s.gameplay_region} / ${s.build_group}` },
    { key: "expiresAt", cell: (s, c) => c.time(s.expires_at) },
];

const matchColumns: Column<LiveMatch>[] = [
    { key: "createdAt", cell: (m, c) => c.time(m.created_at) },
    { key: "matchId", cell: (m) => idCell(`game-matchmaking-activity-match-id-${m.match_id}`, m.match_id) },
    { key: "mode", cell: (m) => `${m.mode_key} v${m.rules_version}` },
    { key: "players", cell: (m) => `${m.players} / ${m.player_count}` },
    { key: "private", cell: (m, c) => yesNo(m.is_private, c) },
    { key: "region", cell: (m) => `${m.gameplay_region} / ${m.build_group}` },
];

const finishedColumns: Column<FinishedMatch>[] = [
    { key: "closedAt", cell: (m, c) => m.closed_at ? c.time(m.closed_at) : "—" },
    { key: "matchId", cell: (m) => idCell(`game-matchmaking-activity-finished-id-${m.match_id}`, m.match_id) },
    { key: "mode", cell: (m) => `${m.mode_key} v${m.rules_version}` },
    { key: "players", cell: (m) => m.player_count },
    { key: "private", cell: (m, c) => yesNo(m.is_private, c) },
];

// Finished matches show their result, rewards and region inside the expanded row, next to the events refresh button.
const finishedDetails: Column<FinishedMatch>[] = [
    { key: "result", cell: (m, c) => `${c.tr(m.state === "completed" ? "stateCompleted" : "stateAborted")} (${m.close_reason || "—"})` },
    { key: "reward", cell: (m, c) => m.reward_state ? c.tr(`reward_${m.reward_state}`) : "—" },
    { key: "region", cell: (m) => `${m.gameplay_region} / ${m.build_group}` },
];

const roomColumns: Column<LiveRoom>[] = [
    { key: "createdAt", cell: (r, c) => c.time(r.created_at) },
    { key: "roomId", cell: (r) => idCell(`game-matchmaking-activity-room-id-${r.room_id}`, r.room_id) },
    { key: "mode", cell: (r) => r.mode_key },
    { key: "state", cell: (r, c) => c.tr(r.state === "assigned" ? "stateRunning" : "stateOpen") },
    { key: "players", cell: (r) => `${r.players} / ${r.max_players}` },
    { key: "private", cell: (r, c) => yesNo(r.private, c) },
    { key: "leader", cell: (r) => idCell(`game-matchmaking-activity-room-leader-id-${r.room_id}`, r.leader_profile_id) },
];

const config: { [L in ActivityList]: { columns: Column<ActivityItemByList[L]>[]; idOf: (item: ActivityItemByList[L]) => string; details?: Column<ActivityItemByList[L]>[] } } = {
    searches: { columns: searchColumns, idOf: (s) => s.ticket_id },
    matches: { columns: matchColumns, idOf: (m) => m.match_id },
    rooms: { columns: roomColumns, idOf: (r) => r.room_id },
    finished: { columns: finishedColumns, idOf: (m) => m.match_id, details: finishedDetails },
};

// Lists whose rows expand to show the match events.
const expandable: ReadonlySet<ActivityList> = new Set<ActivityList>(["matches", "finished"]);

const kebab = (value: string) => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** One live activity list, newest first, paged with Load more. revision reloads it from the first page. */
export function MatchmakingActivityList<L extends ActivityList>({ gameId, list, revision }: { gameId: string; list: L; revision: number }) {
    const { t, locale } = useTranslation();
    const tr = (key: string) => t(`matchmaking.activity.${key}`);
    const { columns, idOf, details } = config[list] as unknown as { columns: Column<ActivityItemByList[L]>[]; idOf: (item: ActivityItemByList[L]) => string; details?: Column<ActivityItemByList[L]>[] };
    const [items, setItems] = useState<ActivityItemByList[L][]>([]);
    const [cursor, setCursor] = useState<string>();
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
    const generation = useRef(0);
    const load = useCallback(async (after?: string) => {
        const current = ++generation.current;
        setLoading(true); setFailed(false);
        try {
            const page = await listMatchmakingActivity(gameId, list, after);
            if (current !== generation.current) return;
            setItems((previous) => after
                ? [...previous, ...page.items.filter((item) => !previous.some((old) => idOf(old) === idOf(item)))]
                : page.items);
            setCursor(page.next_cursor ?? undefined);
        } catch {
            if (current !== generation.current) return;
            setFailed(true); setItems([]); setCursor(undefined);
        } finally { if (current === generation.current) setLoading(false); }
    }, [gameId, list, idOf]);
    useEffect(() => {
        setItems([]); setCursor(undefined); setExpanded(new Set()); void load();
        return () => { generation.current++; };
    }, [load, revision]);
    const ctx: CellContext = { tr, t, time: (value) => new Date(value).toLocaleString(locale) };
    const prefix = `game-matchmaking-activity-${list}`;
    const canExpand = expandable.has(list);
    const toggle = (id: string) => setExpanded((previous) => {
        const next = new Set(previous);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });
    return <div id={prefix} className="space-y-3">
        {failed && <p id={`${prefix}-error`} role="alert" className="text-sm text-destructive">{tr("loadFailed")}</p>}
        {failed && <Button id={`${prefix}-retry`} variant="outline" disabled={loading} onClick={() => void load()}>{t("common.retry")}</Button>}
        {loading && <p id={`${prefix}-loading`} className="text-sm text-muted-foreground">{t("common.loading")}</p>}
        {!loading && !failed && items.length === 0 && <p id={`${prefix}-empty`} className="text-sm text-muted-foreground">{tr(`${list}Empty`)}</p>}
        {items.length > 0 && <div id={`${prefix}-wrapper`} className="overflow-x-auto rounded-md border">
            <table id={`${prefix}-table`} className="w-full text-sm">
                <thead id={`${prefix}-head`} className="bg-muted/50 text-left"><tr id={`${prefix}-heading-row`}>
                    {canExpand && <th id={`${prefix}-column-expand`} className="w-10 px-3 py-3"><span id={`${prefix}-column-expand-label`} className="sr-only">{tr("events")}</span></th>}
                    {columns.map((column) => <th id={`${prefix}-column-${kebab(column.key)}`} key={column.key} className="whitespace-nowrap px-3 py-3 font-medium">{tr(column.key)}</th>)}
                </tr></thead>
                <tbody id={`${prefix}-body`}>{items.map((item) => {
                    const id = idOf(item);
                    const open = expanded.has(id);
                    return <Fragment key={id}>
                        <tr id={`${prefix}-row-${id}`} className="border-t align-top">
                            {canExpand && <td id={`${prefix}-expand-${id}`} className="px-3 py-2">
                                <Button id={`${prefix}-expand-button-${id}`} variant="ghost" size="icon" className="h-8 w-8" aria-expanded={open}
                                    aria-label={tr(open ? "hideEvents" : "showEvents")} onClick={() => toggle(id)}>
                                    {open ? <ChevronDown id={`${prefix}-expand-icon-${id}`} className="h-4 w-4"/> : <ChevronRight id={`${prefix}-expand-icon-${id}`} className="h-4 w-4"/>}
                                </Button>
                            </td>}
                            {columns.map((column) => <td id={`${prefix}-${kebab(column.key)}-${id}`} key={column.key} className="whitespace-nowrap px-3 py-3">{column.cell(item, ctx)}</td>)}
                        </tr>
                        {open && <tr id={`${prefix}-events-row-${id}`} className="bg-muted/20">
                            <td id={`${prefix}-events-cell-${id}`} colSpan={columns.length + 1} className="px-3 pb-4 pt-1">
                                <MatchEventsPanel gameId={gameId} matchId={id} summary={details && <dl id={`${prefix}-details-${id}`} className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                                    {details.map((detail) => <div id={`${prefix}-${kebab(detail.key)}-${id}`} key={detail.key} className="flex items-center gap-2">
                                        <dt id={`${prefix}-${kebab(detail.key)}-label-${id}`} className="text-muted-foreground">{tr(detail.key)}</dt>
                                        <dd id={`${prefix}-${kebab(detail.key)}-value-${id}`} className="font-medium">{detail.cell(item, ctx)}</dd>
                                    </div>)}
                                </dl>}/>
                            </td>
                        </tr>}
                    </Fragment>;
                })}</tbody>
            </table>
        </div>}
        {cursor && <Button id={`${prefix}-more`} variant="outline" disabled={loading} onClick={() => void load(cursor)}>{t("common.loadMore")}</Button>}
    </div>;
}
