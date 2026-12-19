"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Skull, Trophy, X, type LucideIcon } from "lucide-react";
import { listGachaPacks } from "@/lib/inventory-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import type { MatchmakingMode } from "@/lib/game-matchmaking-api";
import type { GachaPack } from "@/types/inventory";

export type RewardPackField = "win_gacha_pack_ids" | "lose_gacha_pack_ids";

// Each list: field, label key, icon and icon colour, so win and lose are told apart at a glance.
const fields: [RewardPackField, string, LucideIcon, string][] = [
    ["win_gacha_pack_ids", "rewardWinPacks", Trophy, "text-amber-400"],
    ["lose_gacha_pack_ids", "rewardLosePacks", Skull, "text-rose-400"],
];

// Must match domain.MaxMatchRewardPacks in ss-go.
const maxPacks = 5;

const labelClass = "flex h-6 items-center text-xs font-medium uppercase tracking-wide text-muted-foreground";

type Props = {
    gameId: string;
    mode: MatchmakingMode;
    disabled: boolean;
    /** Saves one pack list; resolves true once the server accepted it. */
    save: (field: RewardPackField, ids: string[]) => Promise<boolean>;
    /** The help button that opens the rewards panel. */
    help: ReactNode;
};

/** The gacha packs every winning and losing seat opens when a match of this mode completes. */
export function GameMatchmakingRewardPacks({ gameId, mode, disabled, save, help }: Props) {
    const { t } = useTranslation();
    const [packs, setPacks] = useState<GachaPack[] | null>(null);
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        let active = true;
        setPacks(null);
        setLoadFailed(false);
        listGachaPacks({ gameId }, { limit: 100 })
            .then(res => { if (active) setPacks(res.packs ?? []); })
            .catch(() => { if (active) setLoadFailed(true); });
        return () => { active = false; };
    }, [gameId]);

    const packName = (id: string) => packs?.find(pack => pack.id === id)?.name ?? id;

    return <div id="game-matchmaking-rewards" className="col-span-full space-y-3 border-t pt-3">
        <div id="game-matchmaking-rewards-label-row" className="flex items-center gap-1">
            <span id="game-matchmaking-rewards-label" className={labelClass}>{t("matchmaking.rewards")}</span>
            {help}
        </div>
        {loadFailed && <p id="game-matchmaking-rewards-load-error" role="alert" className="text-sm text-destructive">
            {t("matchmaking.rewardPacksLoadFailed")}</p>}
        <div id="game-matchmaking-rewards-lists" className="grid items-start gap-4 sm:grid-cols-2">
            {fields.map(([field, label, Icon, iconClass]) => {
                const id = `game-matchmaking-rewards-${field}`;
                const ids = mode[field] ?? [];
                const choices = (packs ?? []).filter(pack => pack.is_enabled && !ids.includes(pack.id));
                return <div id={`${id}-row`} key={field} className="min-w-0 space-y-2">
                    <div id={`${id}-label`} className={`${labelClass} gap-1.5`}>
                        <Icon id={`${id}-icon`} className={`h-4 w-4 ${iconClass}`} aria-hidden="true"/>
                        {t(`matchmaking.${label}`)}
                    </div>
                    <ul id={`${id}-list`} className="flex flex-wrap gap-2">
                        {ids.length === 0 && <li id={`${id}-empty`} className="text-sm text-muted-foreground">{t("matchmaking.rewardNoPacks")}</li>}
                        {ids.map(packId => <li id={`${id}-pack-${packId}`} key={packId}
                            className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm font-medium">
                            <span id={`${id}-pack-${packId}-name`} className="break-all">{packName(packId)}</span>
                            <button id={`${id}-pack-${packId}-remove`} type="button" disabled={disabled}
                                className="rounded-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
                                aria-label={t("matchmaking.rewardRemovePack", { pack: packName(packId) })}
                                onClick={() => void save(field, ids.filter(item => item !== packId))}>
                                <X id={`${id}-pack-${packId}-remove-icon`} className="h-3.5 w-3.5" aria-hidden="true"/>
                            </button>
                        </li>)}
                    </ul>
                    <select id={`${id}-add`} value="" aria-label={t("matchmaking.rewardAddPack")}
                        disabled={disabled || !packs || ids.length >= maxPacks || choices.length === 0}
                        className="h-9 w-56 max-w-full rounded-md border border-input bg-background px-2 text-sm"
                        onChange={event => { if (event.target.value) void save(field, [...ids, event.target.value]); }}>
                        <option id={`${id}-add-placeholder`} value="">
                            {ids.length >= maxPacks ? t("matchmaking.rewardPackLimit", { max: maxPacks }) : t("matchmaking.rewardAddPack")}
                        </option>
                        {choices.map(pack => <option id={`${id}-add-${pack.id}`} key={pack.id} value={pack.id}>{pack.name}</option>)}
                    </select>
                </div>;
            })}
        </div>
    </div>;
}
