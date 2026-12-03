"use client";

import { useRef, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useTwoFactorLockout } from "@/hooks/use-two-factor-lockout";
import { ApiError } from "@/lib/api-client";
import { factorProof, twoFactorErrorKey, validFactorProof, type TwoFactorProof } from "@/lib/two-factor-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import { useTwoFactorGrace } from "@/hooks/use-two-factor-grace";
import { TwoFactorProofInput } from "@/components/two-factor-proof-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function GameSettingsConfirmDialog<T>({ id, translationKey, saveErrors, onSave, onSaved, onClose }: {
    id: string;
    translationKey: string;
    saveErrors: Readonly<Record<string, string>>;
    onSave: (proof: TwoFactorProof) => Promise<T>;
    onSaved: (settings: T) => void;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { secondsRemaining, lockFor } = useTwoFactorLockout(user?.id);
    const [proof, setProof] = useState("");
    const [recovery, setRecovery] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const submitting = useRef(false);
    const grace = useTwoFactorGrace(true);
    const locked = secondsRemaining > 0;
    const submit = async (value = proof) => {
        if (submitting.current || grace.loading || locked || (!grace.trusted && !validFactorProof(value, recovery))) return;
        submitting.current = true; setBusy(true); setError(null);
        try { onSaved(await onSave(factorProof(value, recovery))); }
        catch (err) {
            grace.requireVerification();
            const code = err instanceof ApiError ? err.data?.message_code : undefined;
            if (code === "TWO_FACTOR_RATE_LIMITED") {
                const seconds = Number(err instanceof ApiError ? err.data?.retry_after : undefined);
                lockFor(Number.isFinite(seconds) && seconds > 0 ? Math.min(300, Math.ceil(seconds)) : 300);
            } else {
                const key = typeof code === "string" && code.startsWith("TWO_FACTOR_") ? twoFactorErrorKey(err)
                    : (typeof code === "string" ? saveErrors[code] : undefined) ?? `${translationKey}.saveFailed`;
                setError(t(key));
            }
        } finally { submitting.current = false; setBusy(false); }
    };
    return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
        <DialogContent id={`${id}-dialog`}>
            <DialogHeader id={`${id}-header`}>
                <DialogTitle id={`${id}-title`}>{t(`${translationKey}.confirmTitle`)}</DialogTitle>
                <DialogDescription id={`${id}-description`}>{t(`${translationKey}.confirmDescription`)}</DialogDescription>
            </DialogHeader>
            {!grace.trusted && <TwoFactorProofInput id={`${id}-proof`} value={proof} onChange={setProof} recovery={recovery} onRecoveryChange={setRecovery} onComplete={value => void submit(value)} disabled={busy || grace.loading || locked}/>}
            {(error || locked) && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{locked ? t("twoFactor.retryIn", { time: `${Math.floor(secondsRemaining / 60)}:${String(secondsRemaining % 60).padStart(2, "0")}` }) : error}</p>}
            <DialogFooter id={`${id}-footer`}>
                <Button id={`${id}-cancel`} variant="outline" disabled={busy} onClick={onClose}>{t("common.cancel")}</Button>
                <Button id={`${id}-save`} disabled={busy || grace.loading || locked || (!grace.trusted && !validFactorProof(proof, recovery))} onClick={() => void submit()}>{t(busy ? "common.saving" : "common.confirm")}</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>;
}
