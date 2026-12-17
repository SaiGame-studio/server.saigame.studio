"use client";

import type { MatchmakingMode } from "@/lib/game-matchmaking-api";
import { buildScenarios, type SimulatedTeam } from "@/lib/matchmaking-scenarios";
import { useTranslation } from "@/lib/i18n/use-translation";

/** What can happen with the saved settings of one mode; recomputed whenever the mode changes. */
export function GameMatchmakingScenarios({ mode }: { mode: MatchmakingMode }) {
    const { t } = useTranslation();
    const scenarios = buildScenarios(mode);

    function teamsText(teams: SimulatedTeam[]) {
        return teams.filter(team => team.players > 0).map(team => {
            const base = team.label
                ? t("matchmaking.scenarios.team", { team: team.label, count: team.players })
                : t("matchmaking.scenarios.noTeam", { count: team.players });
            return team.partyPlayers > 0 ? `${base} ${t("matchmaking.scenarios.withParty", { count: team.partyPlayers })}` : base;
        }).join(" · ");
    }

    return <section id="game-matchmaking-scenarios" className="space-y-3" aria-labelledby="game-matchmaking-scenarios-title">
        <div id="game-matchmaking-scenarios-header" className="space-y-1">
            <h3 id="game-matchmaking-scenarios-title" className="text-base font-semibold">{t("matchmaking.scenarios.title")}</h3>
            <p id="game-matchmaking-scenarios-note" className="text-sm text-muted-foreground">{t("matchmaking.scenarios.note")}</p>
        </div>
        <ul id="game-matchmaking-scenarios-list" className="divide-y text-sm">
            {scenarios.map(scenario => <li id={`game-matchmaking-scenario-${scenario.key}`} key={scenario.key} className="space-y-1 py-3">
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
        </ul>
    </section>;
}
