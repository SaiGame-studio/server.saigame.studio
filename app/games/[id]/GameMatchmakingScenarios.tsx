"use client";

import { useEffect, useState } from "react";
import { CircleCheck, CircleX, Clock, Info, type LucideIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { simulateMatchmakingMode, type MatchmakingMode } from "@/lib/game-matchmaking-api";
import { buildRewardScenarios, buildScenarios, caseKey, scenarioCases, scenarioStatus, type MatchScenario, type ScenarioStatus, type SimulationResults } from "@/lib/matchmaking-scenarios";
import { useTranslation } from "@/lib/i18n/use-translation";
import { RewardDiagram, TeamDiagram } from "./GameMatchmakingScenarioDiagram";
import { GameMatchmakingRewardRules } from "./GameMatchmakingRewardRules";

// Scenario tabs, kept in the scenarios query parameter next to tab=modes.
const scenarioTabs = [["forming", "tabForming"], ["rewards", "tabRewards"], ["events", "tabEvents"]] as const;
type ScenarioTab = (typeof scenarioTabs)[number][0];

// Icon and colour of each scenario status, shown before the one-line result.
const statusIcons: Record<ScenarioStatus, [LucideIcon, string]> = {
    ok: [CircleCheck, "text-emerald-400"],
    wait: [Clock, "text-amber-400"],
    refused: [CircleX, "text-rose-400"],
    info: [Info, "text-sky-400"],
};

function parseScenarioTab(value: string | null): ScenarioTab {
    return value === "rewards" || value === "events" ? value : "forming";
}

/** What can happen with the saved settings of one mode; the server simulates the matches again for each saved version. */
export function GameMatchmakingScenarios({ gameId, mode }: { gameId: string; mode: MatchmakingMode }) {
    const { t } = useTranslation();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const scenarioTab = parseScenarioTab(searchParams.get("scenarios"));
    const version = `${mode.mode_key}:${mode.rules_version}`;
    const [simulation, setSimulation] = useState<{ version: string; results: SimulationResults | null }>({ version: "", results: null });

    useEffect(() => {
        let cancelled = false;
        const cases = scenarioCases(mode);
        const done = (results: SimulationResults | null) => { if (!cancelled) setSimulation({ version, results }); };
        if (cases.length === 0) done(new Map());
        else simulateMatchmakingMode(gameId, mode.mode_key, cases)
            .then(results => done(new Map(cases.map((sizes, i) => [caseKey(sizes), results[i] ?? null]))))
            .catch(() => done(null));
        return () => { cancelled = true; };
        // The saved version identifies the settings; mode is a new object on every list refresh.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gameId, version]);

    const loaded = simulation.version === version;
    const scenarios = loaded && simulation.results ? buildScenarios(mode, simulation.results) : [];
    const rewardScenarios = buildRewardScenarios(mode);

    function selectTab(next: string) {
        const query = new URLSearchParams({ tab: "modes", scenarios: parseScenarioTab(next) });
        router.replace(`${pathname}?${query}`, { scroll: false });
    }

    // Each scenario shows its title and a diagram; the explanation text opens on demand.
    function scenarioList(id: string, list: MatchScenario[]) {
        return <ul id={id} className="divide-y text-sm">
            {list.map(scenario => {
                const itemId = `game-matchmaking-scenario-${scenario.key}`;
                const diagram = scenario.seats ? <RewardDiagram id={`${itemId}-diagram`} seats={scenario.seats}/>
                    : scenario.teams ? <TeamDiagram id={`${itemId}-diagram`} teams={scenario.teams} size={Number(scenario.params.size)}/>
                    : null;
                const status = scenarioStatus(scenario.key);
                const [StatusIcon, statusColor] = statusIcons[status];
                return <li id={itemId} key={scenario.key} className="space-y-2 py-3">
                    <p id={`${itemId}-title`} className="font-medium">{t(`matchmaking.scenarios.${scenario.key}Title`, scenario.params)}</p>
                    <p id={`${itemId}-result`} className="flex items-center gap-1.5 font-semibold">
                        <StatusIcon id={`${itemId}-result-icon`} className={`h-4 w-4 shrink-0 ${statusColor}`} aria-hidden="true"/>
                        <span className="sr-only">{t(`matchmaking.scenarios.status_${status}`)}</span>
                        {t(`matchmaking.scenarios.${scenario.key}Short`, scenario.params)}
                    </p>
                    {diagram}
                    <details id={`${itemId}-details`} className="group">
                        <summary id={`${itemId}-details-toggle`} className="cursor-pointer select-none text-xs font-medium text-blue-400 hover:underline">
                            {t("matchmaking.scenarios.details")}
                        </summary>
                        <div id={`${itemId}-details-content`} className="mt-2 space-y-1">
                            <p id={`${itemId}-body`} className="text-muted-foreground">{t(`matchmaking.scenarios.${scenario.key}`, scenario.params)}</p>
                            <p id={`${itemId}-why`} className="text-muted-foreground">
                                <span id={`${itemId}-why-label`} className="font-medium text-foreground">{t("matchmaking.scenarios.why")}</span>{" "}
                                {t(`matchmaking.scenarios.${scenario.why}`, scenario.params)}
                            </p>
                        </div>
                    </details>
                </li>;
            })}
        </ul>;
    }

    return <section id="game-matchmaking-scenarios" className="space-y-3" aria-labelledby="game-matchmaking-scenarios-title">
        <div id="game-matchmaking-scenarios-header" className="space-y-1">
            <h3 id="game-matchmaking-scenarios-title" className="text-base font-semibold">{t("matchmaking.scenarios.title")}</h3>
            <p id="game-matchmaking-scenarios-note" className="text-sm text-muted-foreground">{t("matchmaking.scenarios.note")}</p>
        </div>
        <Tabs id="game-matchmaking-scenarios-tabs" value={scenarioTab} onValueChange={selectTab}>
            <TabsList id="game-matchmaking-scenarios-tab-list">
                {scenarioTabs.map(([key, label]) => <TabsTrigger id={`game-matchmaking-scenarios-tab-${key}`} key={key} value={key}>
                    {t(`matchmaking.scenarios.${label}`)}
                </TabsTrigger>)}
            </TabsList>
            <TabsContent id="game-matchmaking-scenarios-panel-forming" value="forming" className="space-y-3">
                {!loaded && <p id="game-matchmaking-scenarios-loading" className="text-sm text-muted-foreground" role="status">
                    {t("matchmaking.scenarios.loading")}
                </p>}
                {loaded && !simulation.results && <p id="game-matchmaking-scenarios-error" className="text-sm text-destructive" role="alert">
                    {t("matchmaking.scenarios.loadFailed")}
                </p>}
                {scenarioList("game-matchmaking-scenarios-list", scenarios)}
            </TabsContent>
            <TabsContent id="game-matchmaking-scenarios-panel-rewards" value="rewards" className="space-y-1">
                <p id="game-matchmaking-scenarios-reward-event-note" className="text-sm text-muted-foreground">
                    <span id="game-matchmaking-scenarios-reward-event-note-text">
                        {t("matchmaking.scenarios.rewardEventNote")}{" "}
                        <code id="game-matchmaking-scenarios-reward-event-note-type" className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground">game_reward</code>
                        {" "}{t("matchmaking.scenarios.rewardEventNoteContent")}{" "}
                        <code id="game-matchmaking-scenarios-reward-event-note-winners" className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">winners-…</code>
                        {" / "}
                        <code id="game-matchmaking-scenarios-reward-event-note-losers" className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">losers-…</code>
                    </span>
                </p>
                {scenarioList("game-matchmaking-scenarios-reward-list", rewardScenarios)}
            </TabsContent>
            <TabsContent id="game-matchmaking-scenarios-panel-events" value="events">
                <GameMatchmakingRewardRules/>
            </TabsContent>
        </Tabs>
    </section>;
}
