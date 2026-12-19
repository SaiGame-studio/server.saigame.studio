import { api } from "@/lib/api-client";

export interface MatchmakingModeSettings {
    game_rule: "turn_based" | "client_defined";
    client_transport: "http";
    match_controller: "system" | "lua_script";
    /** Room style only: players may also join a room with its invite code. Pooling hands out codes when max_party_size > 1. */
    allow_room_code: boolean;
    /** A player who leaves a match also leaves their party. Off (default) keeps the party together. */
    leave_match_leaves_party: boolean;
    allow_join_in_progress: boolean;
    /** Gacha packs opened for every winning or losing seat of a completed match; up to 5 enabled packs each. */
    win_gacha_pack_ids: string[];
    lose_gacha_pack_ids: string[];
    /** Display name; editable at any time. */
    mode_name: string;
    /** Pool searches are paired by the server; rooms are created and joined by players. */
    matching_style: "pool" | "room";
    enabled: boolean;
    private_enabled: boolean;
    public_enabled: boolean;
    player_count?: number;
    team_setup?: "neutral" | "coop" | "versus";
    team_count: number;
    team_size: number;
    min_party_size: number;
    max_party_size: number;
    solo_fill: boolean;
    min_players_to_start: number;
    reconnect_grace_seconds: number;
    max_wait_seconds: number;
    regions: string[];
    build_groups: string[];
}

export interface MatchmakingMode extends MatchmakingModeSettings {
    studio_id: string;
    game_id: string;
    is_current: boolean;
    mode_key: string;
    rules_version: number;
    created_at: string;
}

const endpoint = (gameId: string) => `/api/v1/games/${encodeURIComponent(gameId)}/matchmaking/modes`;

export async function listMatchmakingModes(gameId: string): Promise<MatchmakingMode[]> {
    const data = await api.get(`${endpoint(gameId)}?include_metadata=true`, { suppressToast: true });
    return data.modes ?? [];
}

/** Saves the settings as the next rules version of the mode. */
export function saveMatchmakingMode(gameId: string, modeKey: string, settings: MatchmakingModeSettings): Promise<MatchmakingMode> {
    return api.put(`${endpoint(gameId)}/${encodeURIComponent(modeKey)}?include_metadata=true`, settings, { suppressToast: true });
}

/** Soft-deletes a mode. The server refuses once players have used it (MATCHMAKING_MODE_IN_USE). */
export function deleteMatchmakingMode(gameId: string, modeKey: string): Promise<void> {
    return api.delete(`${endpoint(gameId)}/${encodeURIComponent(modeKey)}`, { suppressToast: true });
}

/** Reuse the nonce if the result of a create request is unknown. */
/** Creates a 2-player mode. The server slugs mode_key from the name (adding _2, _3, ... when taken). */
export function createTwoPlayerMode(gameId: string, nonce: string, name: string): Promise<MatchmakingMode> {
    return api.post(`${endpoint(gameId)}?include_metadata=true`, { preset: "two_player", nonce, name }, { suppressToast: true });
}

/** One team of a simulated match; label is null when the mode has no teams. */
export interface SimulatedTeamResult {
    label: string | null;
    players: number;
    /** Indexes, in the case, of the tickets seated in this team. */
    tickets: number[];
    /** Players who came in a party of more than one. */
    party_players: number;
}

/**
 * Runs the server's matcher on fake queues for the saved mode. Each case lists party sizes, oldest first;
 * its result is the teams of the match one pass would start, or null when none starts.
 */
export async function simulateMatchmakingMode(gameId: string, modeKey: string, cases: number[][]): Promise<(SimulatedTeamResult[] | null)[]> {
    const data = await api.post(`${endpoint(gameId)}/${encodeURIComponent(modeKey)}/simulate`, { cases }, { suppressToast: true });
    return data.results ?? [];
}
