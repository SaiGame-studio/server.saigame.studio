import { api } from "@/lib/api-client";
import type { TwoFactorProof } from "@/lib/two-factor-api";

export interface GameGooglePlaySettings {
    game_id: string;
    enabled: boolean;
    web_client_id: string;
    has_client_secret: boolean;
    updated_at: string | null;
}

export interface UpdateGameGooglePlaySettings {
    enabled: boolean;
    web_client_id: string;
    client_secret?: string;
}

const endpoint = (gameId: string) => `/api/v1/games/${encodeURIComponent(gameId)}/google-play`;

export function getGameGooglePlaySettings(gameId: string): Promise<GameGooglePlaySettings> {
    return api.get(endpoint(gameId), { suppressToast: true });
}

export function saveGameGooglePlaySettings(gameId: string, input: UpdateGameGooglePlaySettings, proof: TwoFactorProof): Promise<GameGooglePlaySettings> {
    return api.put(endpoint(gameId), { ...input, ...proof }, { suppressToast: true });
}
