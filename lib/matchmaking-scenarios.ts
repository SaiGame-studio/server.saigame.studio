import type { MatchmakingMode } from "@/lib/game-matchmaking-api";

/** One team of a simulated match: its label (null without teams), player count and ticket indexes. */
export interface SimulatedTeam {
    label: string | null;
    players: number;
    tickets: number[];
    /** Players who came in a party of more than one. */
    partyPlayers: number;
}

/** A scenario line: translation keys under matchmaking.scenarios and their parameters. */
export interface MatchScenario {
    key: string;
    /** Translation key of the explanation: which settings and server rules lead to this outcome. */
    why: string;
    params: Record<string, string | number>;
    /** Teams of the resulting match, or null when no match starts. */
    teams?: SimulatedTeam[] | null;
}

function teamShape(mode: MatchmakingMode) {
    const players = mode.player_count ?? 2;
    if (mode.team_setup === "versus" && mode.team_count > 0) {
        return { teamCount: mode.team_count, teamSize: players / mode.team_count };
    }
    return { teamCount: 1, teamSize: players };
}

/** For every seat count up to limit, the last ticket of the oldest combination that fills it, or -1. */
function partySums(sizes: number[], limit: number) {
    const last = Array<number>(limit + 1).fill(-1);
    const reached = Array<boolean>(limit + 1).fill(false);
    reached[0] = true;
    sizes.forEach((size, i) => {
        for (let s = limit; s >= size; s--) {
            if (!reached[s] && reached[s - size]) {
                reached[s] = true;
                last[s] = i;
            }
        }
    });
    last[0] = sizes.length;
    return last;
}

/**
 * Simulates one pass of public matching for tickets of the given party sizes, oldest first.
 * When that seats too few players, it retries once with parties placed first.
 * Must match selectSeats in ss-go internal/services/matchmaking/matcher.go.
 */
export function simulateMatch(mode: MatchmakingMode, partySizes: number[]): SimulatedTeam[] | null {
    const oldestFirst = partySizes.map((_, i) => i);
    const result = simulateInOrder(mode, partySizes, oldestFirst);
    if (result) return result;
    const parties = oldestFirst.filter(i => partySizes[i] > 1);
    if (parties.length === 0 || parties.length === partySizes.length) return null;
    return simulateInOrder(mode, partySizes, [...parties, ...oldestFirst.filter(i => partySizes[i] <= 1)]);
}

/** Places tickets in the given order; mirrors seatInOrder in matcher.go. */
function simulateInOrder(mode: MatchmakingMode, partySizes: number[], order: number[]): SimulatedTeam[] | null {
    const { teamCount, teamSize } = teamShape(mode);
    const teams: number[][] = Array.from({ length: teamCount }, () => []);
    const free = Array<number>(teamCount).fill(teamSize);
    order.forEach(i => {
        const size = partySizes[i];
        let k = 0;
        free.forEach((f, j) => { if (f > free[k]) k = j; });
        if (size < 1 || size > free[k]) return;
        teams[k].push(i);
        free[k] -= size;
    });
    const reach = teams.map(team => partySums(team.map(i => partySizes[i]), teamSize));
    for (let level = teamSize; level >= 0; level--) {
        const sizes: number[] = [];
        let ok = true;
        reach.forEach(r => {
            if (level + 1 <= teamSize && r[level + 1] >= 0) sizes.push(level + 1);
            else if (r[level] >= 0) sizes.push(level);
            else ok = false;
        });
        if (!ok) continue;
        const total = sizes.reduce((a, b) => a + b, 0);
        if (total < mode.min_players_to_start || total < 1) return null;
        const chosen = teams.map((team, k) => {
            const picked: number[] = [];
            for (let s = sizes[k]; s > 0;) {
                const local = reach[k][s];
                picked.unshift(team[local]);
                s -= partySizes[team[local]];
            }
            const partyPlayers = picked.reduce((sum, i) => sum + (partySizes[i] > 1 ? partySizes[i] : 0), 0);
            return { players: sizes[k], tickets: picked, partyPlayers };
        });
        // Teams with one more player take the first team letters.
        chosen.sort((a, b) => b.players - a.players);
        const versus = mode.team_setup === "versus";
        const coop = mode.team_setup === "coop";
        return chosen.map((team, k) => ({ ...team, label: versus ? String.fromCharCode(65 + k) : coop ? "A" : null }));
    }
    return null;
}

/** The scenarios to show for a mode, in reading order. */
export function buildScenarios(mode: MatchmakingMode): MatchScenario[] {
    const players = mode.player_count ?? 2;
    const start = mode.min_players_to_start;
    const { teamCount, teamSize } = teamShape(mode);
    const party = mode.max_party_size;
    // Settings every explanation may quote.
    const base = { players, start, party, teams: teamCount, size: teamSize,
        wait: mode.max_wait_seconds / 60, grace: mode.reconnect_grace_seconds / 60 };
    const setup = mode.team_setup === "versus" ? "Versus" : mode.team_setup === "coop" ? "Coop" : "Neutral";
    const out: MatchScenario[] = [];
    const add = (key: string, why: string, params: Record<string, number> = {}, teams?: SimulatedTeam[] | null) =>
        out.push({ key, why, params: { ...base, ...params }, teams });
    const solos = (n: number) => Array<number>(n).fill(1);
    if (mode.matching_style === "room") {
        add("roomStart", "roomStartWhy");
        if (start > 1) add("roomBelow", "roomBelowWhy", { count: start - 1 });
        add(`roomTeams${setup}`, `roomTeams${setup}Why`);
        add("roomFull", "roomFullWhy", { next: players + 1 });
        add(mode.allow_room_code ? "roomCodeOn" : "roomCodeOff", mode.allow_room_code ? "roomCodeOnWhy" : "roomCodeOffWhy");
        add("reconnect", "reconnectWhy");
        return out;
    }
    if (start < players) {
        add("poolStart", setup === "Versus" ? "poolStartWhyVersus" : "poolStartWhy", { count: start, empty: players - start }, simulateMatch(mode, solos(start)));
    } else {
        add("poolStartFull", "poolStartFullWhy", { count: start }, simulateMatch(mode, solos(start)));
    }
    if (start > 1) {
        const unlimited = mode.max_wait_seconds === 0;
        add(unlimited ? "poolBelowUnlimited" : "poolBelow", unlimited ? "poolBelowUnlimitedWhy" : "poolBelowWhy", { count: start - 1 });
    }
    if (players > start) add("poolFull", `poolFullWhy${setup}`, { count: players }, simulateMatch(mode, solos(players)));
    add("poolExtra", "poolExtraWhy", { count: players, more: players + 1 });
    if (party <= 1) {
        add("partySolo", "partySoloWhy");
    } else {
        // The fewest other solo players a full party needs before a match includes it.
        for (let others = 0; others <= players - party; others++) {
            const teams = simulateMatch(mode, [party, ...solos(others)]);
            if (teams?.some(team => team.tickets.includes(0))) {
                if (others === 0) add("partyNow", "partyNowWhy", { others }, teams);
                else add("partyWait", setup === "Versus" ? "partyWaitWhyVersus" : "partyWaitWhy", { others }, teams);
                break;
            }
        }
        if (2 * party <= players) {
            const teams = simulateMatch(mode, [party, party]);
            add(teams ? "partyPair" : "partyPairWait", teams ? "partyPairWhy" : "partyPairWaitWhy", {}, teams);
        }
        add("partyFull", "partyFullWhy", { next: party + 1 });
    }
    add("reconnect", "reconnectWhy");
    return out;
}
