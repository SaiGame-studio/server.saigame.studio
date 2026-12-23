"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { activityLists, getMatchmakingActivitySummary, type ActivityList, type MatchmakingActivitySummary } from "@/lib/game-matchmaking-activity-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import { MatchmakingActivityList } from "./MatchmakingActivityList";

function parseActivityList(value: string | null): ActivityList {
    return activityLists.find((list) => list === value) ?? "searches";
}

const summaryStats = [
    { key: "queued_players", label: "queuedPlayers" },
    { key: "queued_searches", label: "queuedSearches" },
    { key: "running_matches", label: "runningMatches" },
    { key: "rooms", label: "rooms" },
] as const;

// Finished matches have no live count: they grow without limit.
const listCount: Partial<Record<ActivityList, keyof MatchmakingActivitySummary>> = {
    searches: "queued_searches",
    matches: "running_matches",
    rooms: "rooms",
};

/** Live queue, matches and rooms of one game, and its finished matches. The selected list is kept in the `list` query parameter. */
export function MatchmakingActivityTab({ gameId }: { gameId: string }) {
    const { t } = useTranslation();
    const tr = (key: string) => t(`matchmaking.activity.${key}`);
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const list = parseActivityList(searchParams.get("list"));
    const [summary, setSummary] = useState<MatchmakingActivitySummary | null>(null);
    const [summaryFailed, setSummaryFailed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [revision, setRevision] = useState(0);
    const generation = useRef(0);

    const loadSummary = useCallback(async () => {
        const current = ++generation.current;
        setLoading(true); setSummaryFailed(false);
        try {
            const result = await getMatchmakingActivitySummary(gameId);
            if (current === generation.current) setSummary(result);
        } catch {
            if (current === generation.current) setSummaryFailed(true);
        } finally { if (current === generation.current) setLoading(false); }
    }, [gameId]);

    useEffect(() => {
        void loadSummary();
        return () => { generation.current++; };
    }, [loadSummary, revision]);

    const selectList = (next: string) => {
        const query = new URLSearchParams({ tab: "activity", list: parseActivityList(next) });
        router.replace(`${pathname}?${query}`, { scroll: false });
    };

    return <section id="game-matchmaking-activity" className="min-w-0 space-y-5">
        <div id="game-matchmaking-activity-summary-row" className="flex flex-wrap items-start justify-between gap-4">
            <dl id="game-matchmaking-activity-summary" className="flex flex-wrap gap-x-10 gap-y-3">
                {summaryStats.map(({ key, label }) => <div id={`game-matchmaking-activity-stat-${key}`} key={key} className="space-y-1">
                    <dt id={`game-matchmaking-activity-stat-${key}-label`} className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{tr(label)}</dt>
                    <dd id={`game-matchmaking-activity-stat-${key}-value`} className="text-2xl font-semibold tabular-nums">{summary ? summary[key].toLocaleString() : "—"}</dd>
                </div>)}
            </dl>
            <TooltipProvider delayDuration={300}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button id="game-matchmaking-activity-refresh-btn" variant="outline" size="icon" disabled={loading} onClick={() => setRevision((r) => r + 1)}>
                            <RefreshCw id="game-matchmaking-activity-refresh-icon" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}/>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">{t("common.refresh")}</TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
        {summaryFailed && <p id="game-matchmaking-activity-summary-error" role="alert" className="text-sm text-destructive">{tr("loadFailed")}</p>}

        <Tabs id="game-matchmaking-activity-tabs" value={list} onValueChange={selectList}>
            <TabsList id="game-matchmaking-activity-tab-list" className="h-auto max-w-full flex-wrap justify-start">
                {activityLists.map((key) => <TabsTrigger id={`game-matchmaking-activity-tab-${key}`} key={key} value={key}>
                    {tr(key)}{summary && listCount[key] ? ` (${summary[listCount[key]].toLocaleString()})` : ""}
                </TabsTrigger>)}
            </TabsList>
        </Tabs>
        <MatchmakingActivityList key={list} gameId={gameId} list={list} revision={revision}/>
    </section>;
}
