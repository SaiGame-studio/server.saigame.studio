"use client";

import { saveGameSteamSettings, type GameSteamSettings, type UpdateGameSteamSettings } from "@/lib/game-steam-api";
import { GameSettingsConfirmDialog } from "./GameSettingsConfirmDialog";

const saveErrors: Record<string, string> = {
    STEAM_SECRETS_UNAVAILABLE: "steam.secretsUnavailable",
    STEAM_REWARD_ITEM_NOT_FOUND: "steam.itemInvalid",
    STEAM_SETTINGS_INVALID: "steam.invalid",
};

export function SteamSettingsConfirmDialog({ gameId, input, onSaved, onClose }: {
    gameId: string; input: UpdateGameSteamSettings; onSaved: (settings: GameSteamSettings) => void; onClose: () => void;
}) {
    return <GameSettingsConfirmDialog id="game-steam-confirm" translationKey="steam" saveErrors={saveErrors}
        onSave={proof => saveGameSteamSettings(gameId, input, proof)} onSaved={onSaved} onClose={onClose}/>;
}
