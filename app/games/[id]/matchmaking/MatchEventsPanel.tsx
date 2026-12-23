"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { listMatchEvents, type MatchEvent } from "@/lib/game-matchmaking-activity-api";
import { useTranslation } from "@/lib/i18n/use-translation";

const columns = ["createdAt", "eventKey", "eventType", "eventData", "proposedBy", "approvedBy"] as const;

/** One match's reported events, oldest first, paged with Load more. Loads when it mounts; the refresh button reloads from the first page. summary sits on the refresh button's row. */
export function MatchEventsPanel({ gameId, matchId, summary }: { gameId: string; matchId: string; summary?: ReactNode }) {
    const { t, locale } = useTranslation();
    const tr = (key: string) => t(`matchmaking.activity.${key}`);
    const [events, setEvents] = useState<MatchEvent[]>([]);
    const [cursor, setCursor] = useState<string>();
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const generation = useRef(0);
    const load = useCallback(async (after?: string) => {
        const current = ++generation.current;
        setLoading(true); setFailed(false);
        try {
            const page = await listMatchEvents(gameId, matchId, after);
            if (current !== generation.current) return;
            setEvents((previous) => after
                ? [...previous, ...page.items.filter((item) => !previous.some((old) => old.event_id === item.event_id))]
                : page.items);
            setCursor(page.next_cursor ?? undefined);
        } catch {
            if (current !== generation.current) return;
            setFailed(true);
        } finally { if (current === generation.current) setLoading(false); }
    }, [gameId, matchId]);
    useEffect(() => {
        void load();
        return () => { generation.current++; };
    }, [load]);
    const cell = (event: MatchEvent, column: (typeof columns)[number]) => {
        switch (column) {
            case "createdAt": return new Date(event.created_at).toLocaleString(locale);
            case "eventKey": return <span id={`${prefix}-key-value-${event.event_id}`} className="font-mono text-xs">{event.event_key}</span>;
            case "eventType": return event.event_type;
            case "eventData": return <span id={`${prefix}-data-value-${event.event_id}`} className="block max-w-xs break-all font-mono text-xs">{event.data}</span>;
            case "proposedBy": return event.proposed_team ? `${event.proposed_by} (${event.proposed_team})` : event.proposed_by;
            case "approvedBy": return event.approved_by.join(", ");
        }
    };
    const prefix = `game-matchmaking-match-events-${matchId}`;
    return <div id={prefix} className="space-y-3">
        <div id={`${prefix}-toolbar`} className="flex items-center justify-between gap-3">
            <div id={`${prefix}-summary`} className="min-w-0">{summary}</div>
            <TooltipProvider delayDuration={300}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button id={`${prefix}-refresh`} variant="outline" size="icon" className="h-8 w-8" disabled={loading} aria-label={t("common.refresh")} onClick={() => void load()}>
                            <RefreshCw id={`${prefix}-refresh-icon`} className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true"/>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent id={`${prefix}-refresh-tooltip`} side="top">{t("common.refresh")}</TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
        {failed && <p id={`${prefix}-error`} role="alert" className="text-sm text-destructive">{tr("eventsLoadFailed")}</p>}
        {failed && <Button id={`${prefix}-retry`} variant="outline" size="sm" disabled={loading} onClick={() => void load(cursor)}>{t("common.retry")}</Button>}
        {loading && <p id={`${prefix}-loading`} className="text-sm text-muted-foreground">{t("common.loading")}</p>}
        {!loading && !failed && events.length === 0 && <p id={`${prefix}-empty`} className="text-sm text-muted-foreground">{tr("eventsEmpty")}</p>}
        {events.length > 0 && <div id={`${prefix}-wrapper`} className="overflow-x-auto">
            <table id={`${prefix}-table`} className="w-full text-sm">
                <thead id={`${prefix}-head`} className="text-left text-muted-foreground"><tr id={`${prefix}-heading-row`}>
                    {columns.map((column) => <th id={`${prefix}-column-${column}`} key={column} className="whitespace-nowrap px-3 py-2 font-medium">{tr(column)}</th>)}
                </tr></thead>
                <tbody id={`${prefix}-body`}>{events.map((event) => <tr id={`${prefix}-row-${event.event_id}`} key={event.event_id} className="border-t border-border/60 align-top">
                    {columns.map((column) => <td id={`${prefix}-${column}-${event.event_id}`} key={column} className="px-3 py-2">{cell(event, column)}</td>)}
                </tr>)}</tbody>
            </table>
        </div>}
        {cursor && !failed && <Button id={`${prefix}-more`} variant="outline" size="sm" disabled={loading} onClick={() => void load(cursor)}>{t("common.loadMore")}</Button>}
    </div>;
}
