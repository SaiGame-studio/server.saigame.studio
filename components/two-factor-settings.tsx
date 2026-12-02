"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useTranslation } from "@/lib/i18n/use-translation";
import { factorProof, validFactorProof, twoFactorApi, twoFactorErrorKey, type TwoFactorSetup, type TwoFactorStatus, type TwoFactorChange, type TwoFactorScope } from "@/lib/two-factor-api";
import { ApiError } from "@/lib/api-client";
import { clearToken } from "@/lib/auth-utils";
import { rejectSessionRefresh } from "@/lib/shared-session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TwoFactorProofInput } from "@/components/two-factor-proof-input";
import { TwoFactorRecoveryCodes } from "@/components/two-factor-recovery-codes";
import { SUPPORT_CHAT_OPEN_EVENT } from "@/components/support-chat-widget";

type SecurityAction = "disable" | "replace" | "regenerate" | TwoFactorScope | null;

export function TwoFactorSettings({ id }: { id: string }) {
    const { t } = useTranslation();
    const { logout, user } = useAuth();
    const [status, setStatus] = useState<TwoFactorStatus | null>(null);
    const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
    const [action, setAction] = useState<SecurityAction>(null);
    const [code, setCode] = useState("");
    const [recovery, setRecovery] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState<TwoFactorChange | null>(null);
    const [studioChanged, setStudioChanged] = useState(false);
    const [lockedUntil, setLockedUntil] = useState(0);
    const locked = lockedUntil > Date.now();
    useEffect(() => {
        if (!lockedUntil) return;
        const timer = setTimeout(() => setLockedUntil(0), Math.max(0, lockedUntil - Date.now()));
        return () => clearTimeout(timer);
    }, [lockedUntil]);
    const handleError = (err: unknown) => {
        setError(t(twoFactorErrorKey(err)));
        if (err instanceof ApiError && err.status === 429) {
            const seconds = Number(err.data?.retry_after);
            setLockedUntil(Date.now() + (seconds > 0 ? seconds : 300) * 1000);
        }
    };
    useEffect(() => {
        if (result) return;
        let cancelled = false;
        twoFactorApi.status().then(value => { if (!cancelled) setStatus(value); })
            .catch(err => { if (!cancelled) setError(t(twoFactorErrorKey(err))); });
        return () => { cancelled = true; };
    }, [t, result]);
    const reset = () => { setSetup(null); setAction(null); setCode(""); setRecovery(false); setError(""); };
    const selectAction = (value: SecurityAction) => { reset(); setAction(value); twoFactorApi.status().then(setStatus).catch(() => setStatus(current => current ? { ...current, verification_required: true } : current)); };
    const begin = async () => {
        setBusy(true); setError("");
        try { setSetup(await twoFactorApi.setup()); setCode(""); setRecovery(false); }
        catch (err) { setError(t(twoFactorErrorKey(err))); }
        finally { setBusy(false); }
    };
    const submitting = useRef(false);
    const preference = action === "studio" || action === "game_login" ? action : null;
    const trusted = !preference && !setup && status?.enabled === true && status.verification_required === false;
    const togglePreference = async (scope: TwoFactorScope, enabled: boolean) => {
        if (submitting.current || locked) return;
        reset();
        if (!enabled) {
            setAction(scope);
            return;
        }
        submitting.current = true;
        setBusy(true);
        try {
            setStatus(await twoFactorApi.setPreference(scope, true));
            if (scope === "studio") setStudioChanged(true);
        } catch (err) {
            handleError(err);
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    };
    const submit = async (event?: FormEvent, value = code) => {
        event?.preventDefault();
        if (submitting.current || locked || (!trusted && !validFactorProof(value, recovery))) return;
        submitting.current = true; setBusy(true); setError("");
        try {
            if (preference) {
                setStatus(await twoFactorApi.setPreference(preference, false, factorProof(value, recovery)));
                reset();
                if (preference === "studio") setStudioChanged(true);
                return;
            }
            if (action === "replace" && !setup) {
                setSetup(await twoFactorApi.replacementSetup(factorProof(value, recovery)));
                setCode(""); setRecovery(false);
                return;
            }
            const changed = setup
                ? action === "replace" ? await twoFactorApi.replacementConfirm(value) : await twoFactorApi.change(true, { code: value })
                : action === "regenerate" ? await twoFactorApi.regenerateRecovery(factorProof(value, recovery))
                : await twoFactorApi.change(false, factorProof(value, recovery));
            reset(); setResult(changed);
        } catch (err) {
            handleError(err);
            if (!preference) twoFactorApi.status().then(setStatus).catch(() => undefined);
        } finally { submitting.current = false; setBusy(false); }
    };
    const hasForm = setup !== null || action !== null;
    const submitKey = preference ? "twoFactor.turnOffScope" : setup ? "twoFactor.confirm" : action === "replace" ? "twoFactor.continueReplacement" : action === "regenerate" ? "twoFactor.regenerateCodes" : "twoFactor.disable";
    return <Card id={id}>
        <CardHeader id="user-2fa-header"><CardTitle id="user-2fa-title">{t("twoFactor.title")}</CardTitle></CardHeader>
        <CardContent id="user-2fa-content" className="space-y-4">
            {error && <p id="user-2fa-error" role="alert" className="text-sm text-destructive">{error}</p>}
            {studioChanged ? <div id="user-2fa-studio-changed" className="space-y-3">
                <p id="user-2fa-studio-changed-message" role="status" className="text-sm">{t("twoFactor.studioPreferenceChanged")}</p>
                <Button id="user-2fa-studio-sign-in" onClick={() => {
                    rejectSessionRefresh();
                    clearToken();
                    window.location.assign("/login");
                }}>{t("twoFactor.signInAgain")}</Button>
            </div> : result ? result.recovery_codes?.length ? <TwoFactorRecoveryCodes id="user-2fa-recovery-codes" codes={result.recovery_codes} issuer={result.issuer || "SaiGame"} accountEmail={user?.email || ""} onContinue={logout} /> : <div id="user-2fa-completed" className="space-y-3">
                <p id="user-2fa-completed-message" className="text-sm">{t("twoFactor.changed")}</p>
                <Button id="user-2fa-sign-in" onClick={logout}>{t("twoFactor.signInAgain")}</Button>
            </div> : status && <>
                <p id="user-2fa-status" className={status.enabled ? "text-sm" : "text-sm text-amber-600 dark:text-amber-400"}>{t(status.enabled ? "twoFactor.authenticatorConnected" : "twoFactor.disabled")}</p>
                {!status.available && <p id="user-2fa-unavailable" className="text-sm text-muted-foreground">{t("twoFactor.unavailable")}</p>}
                {!hasForm && status.enabled && status.studio_2fa_enabled !== undefined && status.game_login_2fa_enabled !== undefined && <div id="user-2fa-scope-settings" className="space-y-3">
                    <div id="user-2fa-studio-row" className="flex items-center justify-between gap-4">
                        <div id="user-2fa-studio-label-group">
                            <label id="user-2fa-studio-label" htmlFor="user-2fa-studio-switch" className="text-sm font-medium">{t("twoFactor.studioScope")}</label>
                            <p id="user-2fa-studio-help" className="text-sm text-muted-foreground">{t(status.can_disable_studio_2fa === false ? "twoFactor.studioLocked" : "twoFactor.studioScopeHelp")}</p>
                        </div>
                        <Switch id="user-2fa-studio-switch" aria-describedby="user-2fa-studio-help" checked={status.studio_2fa_enabled} disabled={busy || locked || !status.available || (status.studio_2fa_enabled && status.can_disable_studio_2fa === false)} onCheckedChange={value => void togglePreference("studio", value)} />
                    </div>
                    <div id="user-2fa-game-row" className="flex items-center justify-between gap-4">
                        <div id="user-2fa-game-label-group">
                            <label id="user-2fa-game-label" htmlFor="user-2fa-game-switch" className="text-sm font-medium">{t("twoFactor.gameScope")}</label>
                            <p id="user-2fa-game-help" className="text-sm text-muted-foreground">{t("twoFactor.gameScopeHelp")}</p>
                        </div>
                        <Switch id="user-2fa-game-switch" aria-describedby="user-2fa-game-help" checked={status.game_login_2fa_enabled} disabled={busy || locked || !status.available} onCheckedChange={value => void togglePreference("game_login", value)} />
                    </div>
                </div>}
                {status.enabled && <p id="user-2fa-recovery-count" className="text-sm">{t("twoFactor.codesRemaining", { count: status.recovery_codes_remaining })}</p>}
                {status.enabled && status.recovery_codes_remaining === 0 && <p id="user-2fa-recovery-warning" className="text-sm text-destructive">{t("twoFactor.noRecoveryCodes")}</p>}
                {!hasForm && <div id="user-2fa-management-actions" className="flex flex-wrap gap-2">
                    {!status.enabled ? <Button id="user-2fa-enable" disabled={busy || !status.available} onClick={begin}>{t("twoFactor.enable")}</Button> : <>
                        <Button id="user-2fa-replace" variant="outline" disabled={busy || !status.available} onClick={() => selectAction("replace")}>{t("twoFactor.changeDevice")}</Button>
                        <Button id="user-2fa-regenerate" variant="outline" disabled={busy} onClick={() => selectAction("regenerate")}>{t("twoFactor.regenerateCodes")}</Button>
                    </>}
                </div>}
                {!hasForm && status.enabled && <div id="user-2fa-disable-row" className="flex flex-wrap items-center gap-2">
                    <Button id="user-2fa-disable" variant="outline" disabled={busy || !status.can_disable} onClick={() => selectAction("disable")}>{t("twoFactor.disable")}</Button>
                    {!status.can_disable && <div id="user-2fa-disable-notes" className="text-sm text-muted-foreground">
                        {status.can_disable_studio_2fa === undefined && <p id="user-2fa-studio-lock" className="text-amber-600 dark:text-amber-400">{t("twoFactor.studioLocked")}</p>}
                        <p id="user-2fa-support-note">{t("twoFactor.disableSupportNote")} <button id="user-2fa-support-chat" type="button" className="font-medium text-primary underline underline-offset-2" onClick={() => window.dispatchEvent(new CustomEvent(SUPPORT_CHAT_OPEN_EVENT))}>Sai</button></p>
                    </div>}
                </div>}
                {action === "replace" && <p id="user-2fa-replace-help" className="text-sm text-muted-foreground">{t(setup ? "twoFactor.replacementScanHelp" : "twoFactor.replacementHelp")}</p>}
                {action === "regenerate" && <p id="user-2fa-regenerate-help" className="text-sm text-muted-foreground">{t("twoFactor.regenerateHelp")}</p>}
                {preference && <p id="user-2fa-scope-proof-help" className="text-sm">{t(preference === "studio" ? "twoFactor.studioScopeProof" : "twoFactor.gameScopeProof")}</p>}
                {setup && <div id="user-2fa-setup" className="space-y-3">
                    <p id="user-2fa-scan-help" className="text-sm">{t("twoFactor.scan")}</p>
                    <img id="user-2fa-qr" src={setup.qr_code} alt={t("twoFactor.qrAlt")} width={256} height={256} />
                    <p id="user-2fa-manual-help" className="text-sm">{t("twoFactor.manualKey")}</p>
                    <code id="user-2fa-secret" className="block break-all rounded bg-muted p-2">{setup.secret}</code>
                    <p id="user-2fa-expiry" className="text-xs text-muted-foreground">{t("twoFactor.setupExpiry")}</p>
                </div>}
                {hasForm && <form id="user-2fa-form" onSubmit={submit} className="space-y-3">
                    {!trusted && <TwoFactorProofInput id="user-2fa-proof" value={code} onChange={setCode} onComplete={value => void submit(undefined, value)} recovery={recovery} onRecoveryChange={setRecovery} disabled={busy || locked} allowRecovery={!setup} />}
                    <div id="user-2fa-actions" className="flex gap-2">
                        <Button id="user-2fa-submit" disabled={busy || locked || (!trusted && !validFactorProof(code, recovery))}>{t(submitKey)}</Button>
                        <Button id="user-2fa-cancel" type="button" variant="outline" disabled={busy} onClick={reset}>{t("twoFactor.cancel")}</Button>
                    </div>
                </form>}
            </>}
        </CardContent>
    </Card>;
}
