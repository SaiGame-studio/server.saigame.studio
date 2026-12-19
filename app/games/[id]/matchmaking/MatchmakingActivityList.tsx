"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/CopyButton";
import { listMatchmakingActivity, type ActivityItemByList, type ActivityList, type LiveMatch, type LiveRoom, type QueuedSearch } from "@/lib/game-matchmaking-activity-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import { MatchEventsDialog } from "./MatchEventsDialog";

interface Column<T> {
    key: string;
    cell: (item: T, ctx: CellContext) => ReactNode;
}

interface CellContext {
    tr: (key: string) => string;
    t: (key: string) => string;
    time: (value: string) => string;
    gameId: string;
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
    { key: "events", cell: (m, c) => <MatchEventsDialog gameId={c.gameId} matchId={m.match_id}/> },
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

const config: { [L in ActivityList]: { columns: Column<ActivityItemByList[L]>[]; idOf: (item: ActivityItemByList[L]) => string } } = {
    searches: { columns: searchColumns, idOf: (s) => s.ticket_id },
    matches: { columns: matchColumns, idOf: (m) => m.match_id },
    rooms: { columns: roomColumns, idOf: (r) => r.room_id },
};

const kebab = (value: string) => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** One live activity list, newest first, paged with Load more. revision reloads it from the first page. */
export function MatchmakingActivityList<L extends ActivityList>({ gameId, list, revision }: { gameId: string; list: L; revision: number }) {
    const { t, locale } = useTranslation();
    const tr = (key: string) => t(`matchmaking.activity.${key}`);
    const { columns, idOf } = config[list] as unknown as { columns: Column<ActivityItemByList[L]>[]; idOf: (item: ActivityItemByList[L]) => string };
    const [items, setItems] = useState<ActivityItemByList[L][]>([]);
    const [cursor, setCursor] = useState<string>();
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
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
        setItems([]); setCursor(undefined); void load();
        return () => { generation.current++; };
    }, [load, revision]);
    const ctx: CellContext = { tr, t, time: (value) => new Date(value).toLocaleString(locale), gameId };
    const prefix = `game-matchmaking-activity-${list}`;
    return <div id={prefix} className="space-y-3">
        {failed && <p id={`${prefix}-error`} role="alert" className="text-sm text-destructive">{tr("loadFailed")}</p>}
        {failed && <Button id={`${prefix}-retry`} variant="outline" disabled={loading} onClick={() => void load()}>{t("common.retry")}</Button>}
        {loading && <p id={`${prefix}-loading`} className="text-sm text-muted-foreground">{t("common.loading")}</p>}
        {!loading && !failed && items.length === 0 && <p id={`${prefix}-empty`} className="text-sm text-muted-foreground">{tr(`${list}Empty`)}</p>}
        {items.length > 0 && <div id={`${prefix}-wrapper`} className="overflow-x-auto rounded-md border">
            <table id={`${prefix}-table`} className="w-full text-sm">
                <thead id={`${prefix}-head`} className="bg-muted/50 text-left"><tr id={`${prefix}-heading-row`}>
                    {columns.map((column) => <th id={`${prefix}-column-${kebab(column.key)}`} key={column.key} className="whitespace-nowrap px-3 py-3 font-medium">{tr(column.key)}</th>)}
                </tr></thead>
                <tbody id={`${prefix}-body`}>{items.map((item) => {
                    const id = idOf(item);
                    return <tr id={`${prefix}-row-${id}`} key={id} className="border-t align-top">
                        {columns.map((column) => <td id={`${prefix}-${kebab(column.key)}-${id}`} key={column.key} className="whitespace-nowrap px-3 py-3">{column.cell(item, ctx)}</td>)}
                    </tr>;
                })}</tbody>
            </table>
        </div>}
        {cursor && <Button id={`${prefix}-more`} variant="outline" disabled={loading} onClick={() => void load(cursor)}>{t("common.loadMore")}</Button>}
    </div>;
}
