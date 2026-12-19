import type { MatchmakingMode, SimulatedTeamResult } from "@/lib/game-matchmaking-api";

/** Results of the server simulation, keyed by caseKey of the party sizes. */
export type SimulationResults = Map<string, SimulatedTeamResult[] | null>;

/** A scenario line: translation keys under matchmaking.scenarios and their parameters. */
export interface MatchScenario {
    key: string;
    /** Translation key of the explanation: which settings and server rules lead to this outcome. */
    why: string;
    params: Record<string, string | number>;
    /** Teams of the resulting match, or null when no match starts. */
    teams?: SimulatedTeamResult[] | null;
}

function teamShape(mode: MatchmakingMode) {
    const players = mode.player_count ?? 2;
    if (mode.team_setup === "versus" && mode.team_count > 0) {
        return { teamCount: mode.team_count, teamSize: players / mode.team_count };
    }
    return { teamCount: 1, teamSize: players };
}

/** With join in progress a lost seat can be taken by a new player, so the reconnect scenario differs. */
function reconnectKey(mode: MatchmakingMode) {
    return mode.allow_join_in_progress ? "reconnectJoin" : "reconnect";
}

const solos = (n: number) => Array<number>(n).fill(1);

export const caseKey = (sizes: number[]) => sizes.join(",");

/** The fake queues (party sizes, oldest first) whose matches the pooling scenarios show. */
export function scenarioCases(mode: MatchmakingMode): number[][] {
    if (mode.matching_style === "room") return [];
    const players = mode.player_count ?? 2;
    const party = mode.max_party_size;
    const cases = [solos(mode.min_players_to_start), solos(players)];
    if (party > 1) {
        for (let others = 0; others <= players - party; others++) cases.push([party, ...solos(others)]);
        if (2 * party <= players) cases.push([party, party]);
    }
    return [...new Map(cases.map(sizes => [caseKey(sizes), sizes])).values()];
}

/** The scenarios to show for a mode, in reading order, using the simulated matches of scenarioCases. */
export function buildScenarios(mode: MatchmakingMode, results: SimulationResults): MatchScenario[] {
    const simulateMatch = (sizes: number[]) => results.get(caseKey(sizes)) ?? null;
    const players = mode.player_count ?? 2;
    const start = mode.min_players_to_start;
    const { teamCount, teamSize } = teamShape(mode);
    const party = mode.max_party_size;
    // Settings every explanation may quote.
    const base = { players, start, party, teams: teamCount, size: teamSize,
        wait: mode.max_wait_seconds / 60, grace: mode.reconnect_grace_seconds / 60 };
    const setup = mode.team_setup === "versus" ? "Versus" : mode.team_setup === "coop" ? "Coop" : "Neutral";
    const out: MatchScenario[] = [];
    const add = (key: string, why: string, params: Record<string, number> = {}, teams?: SimulatedTeamResult[] | null) =>
        out.push({ key, why, params: { ...base, ...params }, teams });
    if (mode.matching_style === "room") {
        add("roomStart", "roomStartWhy");
        if (start > 1) add("roomBelow", "roomBelowWhy", { count: start - 1 });
        add(`roomTeams${setup}`, `roomTeams${setup}Why`);
        add("roomFull", "roomFullWhy", { next: players + 1 });
        add(mode.allow_room_code ? "roomCodeOn" : "roomCodeOff", mode.allow_room_code ? "roomCodeOnWhy" : "roomCodeOffWhy");
        add(reconnectKey(mode), `${reconnectKey(mode)}Why`);
        return out;
    }
    if (start < players) {
        add("poolStart", setup === "Versus" ? "poolStartWhyVersus" : "poolStartWhy", { count: start, empty: players - start }, simulateMatch(solos(start)));
    } else {
        add("poolStartFull", "poolStartFullWhy", { count: start }, simulateMatch(solos(start)));
    }
    if (start > 1) {
        const unlimited = mode.max_wait_seconds === 0;
        add(unlimited ? "poolBelowUnlimited" : "poolBelow", unlimited ? "poolBelowUnlimitedWhy" : "poolBelowWhy", { count: start - 1 });
    }
    if (players > start) add("poolFull", `poolFullWhy${setup}`, { count: players }, simulateMatch(solos(players)));
    add("poolExtra", "poolExtraWhy", { count: players, more: players + 1 });
    if (party <= 1) {
        add("partySolo", "partySoloWhy");
    } else {
        // The fewest other solo players a full party needs before a match includes it.
        for (let others = 0; others <= players - party; others++) {
            const teams = simulateMatch([party, ...solos(others)]);
            if (teams?.some(team => team.tickets.includes(0))) {
                if (others === 0) add("partyNow", "partyNowWhy", { others }, teams);
                else add("partyWait", setup === "Versus" ? "partyWaitWhyVersus" : "partyWaitWhy", { others }, teams);
                break;
            }
        }
        if (2 * party <= players) {
            const teams = simulateMatch([party, party]);
            add(teams ? "partyPair" : "partyPairWait", teams ? "partyPairWhy" : "partyPairWaitWhy", {}, teams);
        }
        add("partyFull", "partyFullWhy", { next: party + 1 });
    }
    add(reconnectKey(mode), `${reconnectKey(mode)}Why`);
    return out;
}
