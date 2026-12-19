"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { listMatchEvents, type MatchEvent } from "@/lib/game-matchmaking-activity-api";
import { useTranslation } from "@/lib/i18n/use-translation";

/** Button that opens one match's reported events, oldest first, paged with Load more. */
export function MatchEventsDialog({ gameId, matchId }: { gameId: string; matchId: string }) {
    const { t, locale } = useTranslation();
    const tr = (key: string, params?: Record<string, string>) => t(`matchmaking.activity.${key}`, params);
    const [open, setOpen] = useState(false);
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
        if (!open) return;
        setEvents([]); setCursor(undefined); void load();
        return () => { generation.current++; };
    }, [open, load]);
    const prefix = `game-matchmaking-match-events-${matchId}`;
    const columns = ["createdAt", "eventKey", "eventType", "eventData", "proposedBy", "approvedBy"] as const;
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
    return <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
            <Button id={`${prefix}-open`} variant="outline" size="sm">{tr("viewEvents")}</Button>
        </DialogTrigger>
        <DialogContent id={`${prefix}-dialog`} className="max-h-[85vh] max-w-4xl overflow-y-auto">
            <DialogHeader id={`${prefix}-header`}>
                <DialogTitle id={`${prefix}-title`}>{tr("eventsTitle")}</DialogTitle>
                <DialogDescription id={`${prefix}-description`} className="break-all">{tr("eventsDescription", { matchId })}</DialogDescription>
            </DialogHeader>
            {failed && <p id={`${prefix}-error`} role="alert" className="text-sm text-destructive">{tr("eventsLoadFailed")}</p>}
            {failed && <Button id={`${prefix}-retry`} variant="outline" disabled={loading} onClick={() => void load(cursor)}>{t("common.retry")}</Button>}
            {loading && <p id={`${prefix}-loading`} className="text-sm text-muted-foreground">{t("common.loading")}</p>}
            {!loading && !failed && events.length === 0 && <p id={`${prefix}-empty`} className="text-sm text-muted-foreground">{tr("eventsEmpty")}</p>}
            {events.length > 0 && <div id={`${prefix}-wrapper`} className="overflow-x-auto rounded-md border">
                <table id={`${prefix}-table`} className="w-full text-sm">
                    <thead id={`${prefix}-head`} className="bg-muted/50 text-left"><tr id={`${prefix}-heading-row`}>
                        {columns.map((column) => <th id={`${prefix}-column-${column}`} key={column} className="whitespace-nowrap px-3 py-3 font-medium">{tr(column)}</th>)}
                    </tr></thead>
                    <tbody id={`${prefix}-body`}>{events.map((event) => <tr id={`${prefix}-row-${event.event_id}`} key={event.event_id} className="border-t align-top">
                        {columns.map((column) => <td id={`${prefix}-${column}-${event.event_id}`} key={column} className="px-3 py-3">{cell(event, column)}</td>)}
                    </tr>)}</tbody>
                </table>
            </div>}
            {cursor && !failed && <Button id={`${prefix}-more`} variant="outline" disabled={loading} onClick={() => void load(cursor)}>{t("common.loadMore")}</Button>}
        </DialogContent>
    </Dialog>;
}
