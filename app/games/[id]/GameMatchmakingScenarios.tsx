"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { simulateMatchmakingMode, type MatchmakingMode, type SimulatedTeamResult } from "@/lib/game-matchmaking-api";
import { buildRewardScenarios, buildScenarios, caseKey, scenarioCases, type MatchScenario, type SimulationResults } from "@/lib/matchmaking-scenarios";
import { useTranslation } from "@/lib/i18n/use-translation";

// Scenario tabs, kept in the scenarios query parameter next to tab=modes.
const scenarioTabs = [["forming", "tabForming"], ["rewards", "tabRewards"]] as const;
type ScenarioTab = (typeof scenarioTabs)[number][0];

function parseScenarioTab(value: string | null): ScenarioTab {
    return value === "rewards" ? "rewards" : "forming";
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

    function teamsText(teams: SimulatedTeamResult[]) {
        return teams.filter(team => team.players > 0).map(team => {
            const base = team.label
                ? t("matchmaking.scenarios.team", { team: team.label, count: team.players })
                : t("matchmaking.scenarios.noTeam", { count: team.players });
            return team.party_players > 0 ? `${base} ${t("matchmaking.scenarios.withParty", { count: team.party_players })}` : base;
        }).join(" · ");
    }

    function scenarioList(id: string, list: MatchScenario[]) {
        return <ul id={id} className="divide-y text-sm">
            {list.map(scenario => <li id={`game-matchmaking-scenario-${scenario.key}`} key={scenario.key} className="space-y-1 py-3">
                <p id={`game-matchmaking-scenario-${scenario.key}-title`} className="font-medium">
                    {t(`matchmaking.scenarios.${scenario.key}Title`, scenario.params)}
                </p>
                <p id={`game-matchmaking-scenario-${scenario.key}-body`} className="text-muted-foreground">
                    {t(`matchmaking.scenarios.${scenario.key}`, scenario.params)}
                    {scenario.teams && <span id={`game-matchmaking-scenario-${scenario.key}-teams`} className="block font-medium text-foreground">
                        {teamsText(scenario.teams)}
                    </span>}
                </p>
                <p id={`game-matchmaking-scenario-${scenario.key}-why`} className="text-muted-foreground">
                    <span id={`game-matchmaking-scenario-${scenario.key}-why-label`} className="font-medium text-foreground">
                        {t("matchmaking.scenarios.why")}
                    </span>{" "}
                    {t(`matchmaking.scenarios.${scenario.why}`, scenario.params)}
                </p>
            </li>)}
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
            <TabsContent id="game-matchmaking-scenarios-panel-rewards" value="rewards">
                {scenarioList("game-matchmaking-scenarios-reward-list", rewardScenarios)}
            </TabsContent>
        </Tabs>
    </section>;
}
