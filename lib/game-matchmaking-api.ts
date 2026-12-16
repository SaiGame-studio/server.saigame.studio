import { api } from "@/lib/api-client";

export const ROOM_SETTING_KEYS = ["max_players", "allow_short_handed", "min_players_to_start", "reconnect_grace_seconds"] as const;
export type RoomSettingKey = (typeof ROOM_SETTING_KEYS)[number];

export interface MatchmakingModeSettings {
    game_rule: "external" | "turn_based";
    client_transport: "http";
    enabled: boolean;
    private_enabled: boolean;
    public_enabled: boolean;
    team_count: number;
    team_size: number;
    min_party_size: number;
    max_party_size: number;
    solo_fill: boolean;
    private_min_players: number;
    private_max_players: number;
    allow_short_handed: boolean;
    min_players_to_start: number;
    reconnect_grace_seconds: number;
    max_wait_seconds: number;
    regions: string[];
    build_groups: string[];
    player_room_settings_enabled: boolean;
    player_overridable: RoomSettingKey[];
}

export interface MatchmakingMode extends MatchmakingModeSettings {
    mode_key: string;
    rules_version: number;
    created_at: string;
}

const endpoint = (gameId: string) => `/api/v1/games/${encodeURIComponent(gameId)}/matchmaking/modes`;

export async function listMatchmakingModes(gameId: string): Promise<MatchmakingMode[]> {
    const data = await api.get(endpoint(gameId), { suppressToast: true });
    return data.modes ?? [];
}

/** Saves the settings as the next rules version of the mode. */
export function saveMatchmakingMode(gameId: string, modeKey: string, settings: MatchmakingModeSettings): Promise<MatchmakingMode> {
    return api.put(`${endpoint(gameId)}/${encodeURIComponent(modeKey)}`, settings, { suppressToast: true });
}

/** Soft-deletes a mode. The server refuses once players have used it (MATCHMAKING_MODE_IN_USE). */
export function deleteMatchmakingMode(gameId: string, modeKey: string): Promise<void> {
    return api.delete(`${endpoint(gameId)}/${encodeURIComponent(modeKey)}`, { suppressToast: true });
}

/** Reuse the nonce if the result of a create request is unknown. */
export function createTurnDuel(gameId: string, nonce: string): Promise<MatchmakingMode> {
    return api.post(endpoint(gameId), { preset: "turn_based_1v1", nonce }, { suppressToast: true });
}
