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
    teams?: ScenarioTeam[] | null;
    /** Reward scenarios: every seat, what its client sends and what it gets, drawn as a diagram. */
    seats?: RewardSeat[];
}

/** How a scenario ends, shown as an icon before its one-line result. */
export type ScenarioStatus = "ok" | "wait" | "refused" | "info";

const scenarioStatuses: Record<string, ScenarioStatus> = {
    poolStart: "ok", poolStartFull: "ok", poolFull: "ok", poolExtra: "ok", partyNow: "ok", partyPair: "ok", roomStart: "ok", rewardGive: "ok", rewardOneWinner: "ok", rewardAllLose: "ok",
    poolBelow: "wait", poolBelowUnlimited: "wait", partyWait: "wait", partyPairWait: "wait", roomBelow: "wait",
    partyFull: "refused", roomFull: "refused", rewardNone: "refused", rewardLeft: "refused", rewardOff: "refused", rewardNoLosers: "refused",
};

/** The status of a scenario key; scenarios that only describe a rule are "info". */
export function scenarioStatus(key: string): ScenarioStatus {
    return scenarioStatuses[key] ?? "info";
}

/** A simulated team with the size of each search seated in it, so a party is drawn as one group. */
export interface ScenarioTeam extends SimulatedTeamResult {
    /** Player count of each search (1 = solo player, more = one party), in seating order. */
    groups: number[];
}

/** One seat of a reward diagram. */
export interface RewardSeat {
    seat: string;
    /** Team index for the seat colour; null without teams. */
    team: number | null;
    /** The game_reward contents this seat's client sends, if any. */
    sends?: string[];
    outcome: "win" | "lose" | "left" | "nothing" | "pending";
    /** Packs the seat opens for a win or lose outcome. */
    packs?: number;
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
    const simulateMatch = (sizes: number[]): ScenarioTeam[] | null =>
        results.get(caseKey(sizes))?.map(team => ({ ...team, groups: team.tickets.map(ticket => sizes[ticket] ?? 1) })) ?? null;
    const players = mode.player_count ?? 2;
    const start = mode.min_players_to_start;
    const { teamCount, teamSize } = teamShape(mode);
    const party = mode.max_party_size;
    // Settings every explanation may quote.
    const base = { players, start, party, teams: teamCount, size: teamSize,
        wait: mode.max_wait_seconds / 60, grace: mode.reconnect_grace_seconds / 60 };
    const setup = mode.team_setup === "versus" ? "Versus" : mode.team_setup === "coop" ? "Coop" : "Neutral";
    const out: MatchScenario[] = [];
    const add = (key: string, why: string, params: Record<string, string | number> = {}, teams?: ScenarioTeam[] | null) =>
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

/** Seat letters A, B, C… of a match with this many players. */
const seatLetters = (players: number) => Array.from({ length: players }, (_, i) => String.fromCharCode(65 + i));

/**
 * Match reward scenarios: what the game client sends and who opens the win or lose packs.
 * "winners-…" picks the seats that open the win packs and "losers-…" the seats that open the lose packs; each
 * side is agreed on its own. The example winners are team A in versus (seats dealt A, B, A, B…), everyone in
 * co-op and seat A without teams.
 */
export function buildRewardScenarios(mode: MatchmakingMode): MatchScenario[] {
    const { teamCount } = teamShape(mode);
    const out: MatchScenario[] = [];
    const add = (key: string, why: string, params: Record<string, string | number>, seatList?: RewardSeat[]) =>
        out.push({ key, why, params, seats: seatList });
    const win = mode.win_gacha_pack_ids?.length ?? 0;
    const lose = mode.lose_gacha_pack_ids?.length ?? 0;
    if (win === 0 && lose === 0) {
        add("rewardOff", "rewardOffWhy", {});
        return out;
    }
    const seats = seatLetters(mode.player_count ?? 2);
    const team = (i: number) => mode.team_setup === "versus" ? i % teamCount : mode.team_setup === "coop" ? 0 : null;
    const needed = Math.floor(seats.length / 2) + 1;
    const players = seats.length;
    const winners = mode.team_setup === "versus" ? seats.filter((_, i) => i % teamCount === 0)
        : mode.team_setup === "coop" ? seats : seats.slice(0, 1);
    const losers = seats.filter(seat => !winners.includes(seat));
    const contents = (w: string[], l: string[]) => [
        ...(w.length ? [`winners-${w.join("")}`] : []),
        ...(l.length ? [`losers-${l.join("")}`] : []),
    ];
    // Every seat sends the same contents; each seat opens the packs of the agreed side it is in, or nothing.
    const agreed = (w: string[], l: string[], sends = contents(w, l)) => seats.map((seat, i): RewardSeat =>
        w.includes(seat) ? { seat, team: team(i), sends, outcome: "win", packs: win }
            : l.includes(seat) ? { seat, team: team(i), sends, outcome: "lose", packs: lose }
                : { seat, team: team(i), sends, outcome: "nothing" });
    const list = (letters: string[]) => letters.join(", ");
    const example = `winners-${winners.join("")}`;
    const exampleLose = losers.length ? `losers-${losers.join("")}` : `losers-${seats.join("")}`;

    add("rewardSend", "rewardSendWhy", { example, exampleLose, key: example.toLowerCase() },
        seats.map((seat, i) => ({ seat, team: team(i), sends: contents(winners, losers), outcome: "pending" })));
    if (winners.length > 1) {
        add("rewardGive", "rewardGiveWhy", { winners: list(winners), losers: list(losers) || "—", win, lose, needed, players },
            agreed(winners, losers));
    }
    // One player wins and every other seat loses.
    const solo = seats.slice(0, 1);
    const rest = seats.slice(1);
    add("rewardOneWinner", "rewardOneWinnerWhy", { seat: solo[0], losers: list(rest) || "—", win, lose, needed, players },
        agreed(solo, rest));
    // Without a losers-… result the other seats open nothing.
    if (losers.length) {
        add("rewardNoLosers", "rewardNoLosersWhy", { example, losers: list(losers) }, agreed(winners, [], [example]));
    }
    // Everyone lost: only losers-… with every seat.
    add("rewardAllLose", "rewardAllLoseWhy", { content: `losers-${seats.join("")}`, lose }, agreed([], seats));
    // Every seat claims its own win, so no result reaches more than half the seats.
    add("rewardNone", "rewardNoneWhy", { needed, players },
        seats.map((seat, i) => ({ seat, team: team(i), sends: [`winners-${seat}`], outcome: "nothing" })));
    // The first winner leaves before the end; in a 1v1 that is the only winner.
    const leaver = winners[0];
    add("rewardLeft", "rewardLeftWhy", { seat: leaver },
        agreed(winners, losers).map(seat => seat.seat === leaver ? { seat: seat.seat, team: seat.team, outcome: "left" } : seat));
    return out;
}
