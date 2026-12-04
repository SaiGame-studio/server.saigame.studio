import { api } from "@/lib/api-client";

export interface GamePermissions {
    is_owner: boolean;
    has_game_access: boolean;
    permissions: string[];
}

// Returns 200 with an empty list when the caller has no access to the game.
export async function getMyGamePermissions(gameId: string): Promise<GamePermissions> {
    const result: { success: boolean; data: GamePermissions } = await api.get(`/api/v1/games/${encodeURIComponent(gameId)}/permissions/me`, { suppressToast: true });
    return result.data;
}
