import { api } from "@/lib/api-client";

/** Live matchmaking counts of one game. */
export interface MatchmakingActivitySummary {
    /** Searches waiting in the queue, one per party. */
    queued_searches: number;
    /** Sum of the party sizes of those searches. */
    queued_players: number;
    running_matches: number;
    /** Open and running rooms of room-style modes. */
    rooms: number;
}

export interface QueuedSearch {
    ticket_id: string;
    party_id: string;
    mode_key: string;
    rules_version: number;
    party_size: number;
    profile_ids: string[];
    gameplay_region: string;
    build_group: string;
    queued_at: string;
    expires_at: string;
}

export interface LiveMatch {
    match_id: string;
    mode_key: string;
    rules_version: number;
    game_rule: string;
    team_setup: string;
    player_count: number;
    /** Seats not yet released. */
    players: number;
    is_private: boolean;
    gameplay_region: string;
    build_group: string;
    created_at: string;
}

/** One completed or aborted match. */
export interface FinishedMatch {
    match_id: string;
    mode_key: string;
    rules_version: number;
    game_rule: string;
    team_setup: string;
    player_count: number;
    is_private: boolean;
    gameplay_region: string;
    build_group: string;
    state: "completed" | "aborted";
    /** Why it closed, for example mutual_finish, all_left or idle_timeout. */
    close_reason: string;
    /** Completed matches: pending, done, none or failed. Empty for aborted matches. */
    reward_state: "" | "pending" | "done" | "none" | "failed";
    created_at: string;
    closed_at: string | null;
}

export interface LiveRoom {
    room_id: string;
    mode_key: string;
    leader_profile_id: string;
    players: number;
    max_players: number;
    private: boolean;
    /** "forming" before the match starts, "assigned" while it runs. */
    state: "forming" | "assigned";
    created_at: string;
}

/** One Load more page; next_cursor is null on the last page. */
export interface ActivityPage<T> {
    items: T[];
    next_cursor: string | null;
}

export const activityLists = ["searches", "rooms", "matches", "finished"] as const;
export type ActivityList = (typeof activityLists)[number];

export interface ActivityItemByList {
    searches: QueuedSearch;
    matches: LiveMatch;
    rooms: LiveRoom;
    finished: FinishedMatch;
}

const listPath: Record<ActivityList, string> = {
    searches: "searches",
    matches: "matches",
    rooms: "rooms",
    finished: "finished-matches",
};

const endpoint = (gameId: string) => `/api/v1/games/${encodeURIComponent(gameId)}/matchmaking/activity`;

export function getMatchmakingActivitySummary(gameId: string): Promise<MatchmakingActivitySummary> {
    return api.get(endpoint(gameId), { suppressToast: true });
}

export function listMatchmakingActivity<L extends ActivityList>(gameId: string, list: L, after?: string): Promise<ActivityPage<ActivityItemByList[L]>> {
    const query = new URLSearchParams({ limit: "20" });
    if (after) query.set("after", after);
    return api.get(`${endpoint(gameId)}/${listPath[list]}?${query}`, { suppressToast: true });
}

/** One reported content of a match event key and the seats that sent it. */
export interface MatchEvent {
    event_id: string;
    match_id: string;
    event_key: string;
    event_type: string;
    data: string;
    /** Seat that sent this content first. */
    proposed_by: string;
    proposed_team?: string;
    /** Seats that sent this exact content, the proposer first. */
    approved_by: string[];
    created_at: string;
}

/** One match's events, oldest first, paged with Load more. Works for any match state. */
export function listMatchEvents(gameId: string, matchId: string, after?: string): Promise<ActivityPage<MatchEvent>> {
    const query = new URLSearchParams({ limit: "20" });
    if (after) query.set("after", after);
    return api.get(`${endpoint(gameId)}/matches/${encodeURIComponent(matchId)}/events?${query}`, { suppressToast: true });
}
