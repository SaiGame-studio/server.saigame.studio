"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getGameGooglePlaySettings, saveGameGooglePlaySettings, type GameGooglePlaySettings, type UpdateGameGooglePlaySettings } from "@/lib/game-google-play-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import { GameSettingsConfirmDialog } from "./GameSettingsConfirmDialog";

const clientIDPattern = /^.+\.apps\.googleusercontent\.com$/;
const saveErrors: Record<string, string> = {
    GOOGLE_PLAY_SETTINGS_INVALID: "googlePlay.invalid",
    GAME_SECRETS_UNAVAILABLE: "googlePlay.secretsUnavailable",
};

export function GameGooglePlaySettingsCard({ gameId }: { gameId: string }) {
    const { t } = useTranslation();
    const [settings, setSettings] = useState<GameGooglePlaySettings | null>(null);
    const [enabled, setEnabled] = useState(false);
    const [clientID, setClientID] = useState("");
    const [secret, setSecret] = useState("");
    const [removeSecret, setRemoveSecret] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);
    const [pending, setPending] = useState<UpdateGameGooglePlaySettings | null>(null);

    function apply(value: GameGooglePlaySettings) {
        setSettings(value);
        setEnabled(value.enabled);
        setClientID(value.web_client_id);
        setSecret("");
        setRemoveSecret(false);
    }

    useEffect(() => {
        let active = true;
        getGameGooglePlaySettings(gameId)
            .then(value => { if (active) apply(value); })
            .catch(() => { if (active) setError("googlePlay.loadFailed"); });
        return () => { active = false; };
    }, [gameId]);

    function prepareSave() {
        const webClientID = clientID.trim();
        const newSecret = secret.trim();
        const hasSecret = !removeSecret && Boolean(newSecret || settings?.has_client_secret);
        setSaved(false);
        if ((webClientID !== "" && !clientIDPattern.test(webClientID)) || (enabled && (!webClientID || !hasSecret))) {
            setError("googlePlay.invalid");
            return;
        }
        setError(null);
        setPending({
            enabled,
            web_client_id: webClientID,
            ...(removeSecret ? { client_secret: "" } : newSecret ? { client_secret: newSecret } : {}),
        });
    }

    const disabled = pending !== null;
    return <section id="game-google-play-settings" className="space-y-6" aria-labelledby="game-google-play-title">
        <h2 id="game-google-play-title" className="text-lg font-semibold">{t("googlePlay.title")}</h2>
        {error && <p id="game-google-play-error" role="alert" className="text-sm text-destructive">{t(error)}</p>}
        {saved && <p id="game-google-play-saved" role="status" className="text-sm text-foreground">{t("googlePlay.saved")}</p>}
        {!settings && !error && <p id="game-google-play-loading" role="status" className="text-sm text-muted-foreground">{t("common.loading")}</p>}
        {settings && <form id="game-google-play-form" onSubmit={event => { event.preventDefault(); prepareSave(); }}>
            <div id="game-google-play-enabled-row" className="flex items-center justify-between gap-4 border-b border-border/50 pb-5">
                <Label id="game-google-play-enabled-label" htmlFor="game-google-play-enabled">{t("googlePlay.enabled")}</Label>
                <Switch id="game-google-play-enabled" className="shrink-0" checked={enabled} disabled={disabled}
                    onCheckedChange={checked => { setEnabled(checked); if (checked) setRemoveSecret(false); }}/>
            </div>
            <div id="game-google-play-client-id-row" className="flex flex-col gap-3 border-b border-border/50 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
                <Label id="game-google-play-client-id-label" htmlFor="game-google-play-client-id">{t("googlePlay.clientID")}</Label>
                <Input id="game-google-play-client-id" className="w-full sm:w-96 lg:w-[28rem]" autoCapitalize="none" spellCheck={false}
                    maxLength={255} value={clientID} onChange={event => setClientID(event.target.value)} disabled={disabled}/>
            </div>
            <div id="game-google-play-secret-row" className="flex flex-col gap-3 border-b border-border/50 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                <div id="game-google-play-secret-label-group" className="min-w-0 space-y-1">
                    <Label id="game-google-play-secret-label" htmlFor="game-google-play-secret">{t("googlePlay.secret")}</Label>
                    {settings.has_client_secret && <p id="game-google-play-secret-status" className="text-sm text-muted-foreground">{t("googlePlay.secretSaved")}</p>}
                </div>
                <Input id="game-google-play-secret" className="w-full shrink-0 sm:w-96 lg:w-[28rem]" type="password" autoComplete="new-password"
                    maxLength={512} value={secret} onChange={event => setSecret(event.target.value)} disabled={disabled || removeSecret}
                    aria-describedby={settings.has_client_secret ? "game-google-play-secret-status" : undefined}/>
            </div>
            {settings.has_client_secret && <div id="game-google-play-remove-secret-row" className="flex items-center justify-between gap-4 border-b border-border/50 py-5">
                <Label id="game-google-play-remove-secret-label" htmlFor="game-google-play-remove-secret">{t("googlePlay.removeSecret")}</Label>
                <Switch id="game-google-play-remove-secret" className="shrink-0" checked={removeSecret}
                    disabled={disabled || enabled} onCheckedChange={setRemoveSecret}/>
            </div>}
            <Button id="game-google-play-save" className="mt-5" type="submit" disabled={disabled}>{t("common.save")}</Button>
        </form>}
        {pending && <GameSettingsConfirmDialog id="game-google-play-confirm" translationKey="googlePlay" saveErrors={saveErrors}
            onSave={proof => saveGameGooglePlaySettings(gameId, pending, proof)} onClose={() => setPending(null)}
            onSaved={value => { apply(value); setPending(null); setSaved(true); }}/>}
    </section>;
}
