"use client";

import { useState, type ReactNode } from "react";
import { InlineEditField } from "./InlineEditField";
import { useTranslation } from "@/lib/i18n/use-translation";
import type { MatchmakingMode } from "@/lib/game-matchmaking-api";

export type PoolValueField = "regions" | "build_groups";

const fields = [["regions", "regions"], ["build_groups", "buildGroups"]] as const;

// Must match maxPoolValuesPerList and poolValuePattern in ss-go.
const maxValues = 20;
const valuePattern = /^[a-z0-9_.-]{1,32}$/;

/** Splits a comma-separated draft into values, or returns null when the list would be refused. */
function parseValues(draft: string) {
    const values = draft.split(",").map(value => value.trim()).filter(Boolean);
    const valid = values.length >= 1 && values.length <= maxValues &&
        values.every(value => valuePattern.test(value)) && new Set(values).size === values.length;
    return valid ? values : null;
}

type Props = {
    mode: MatchmakingMode;
    disabled: boolean;
    /** Saves one list; resolves true once the server accepted it. */
    save: (field: PoolValueField, values: string[]) => Promise<boolean>;
    /** The help button that opens the field's right-side panel. */
    help: (id: string, label: string, field: PoolValueField) => ReactNode;
};

/** Gameplay regions and build groups of a pooling mode: players only meet others who search with the same pair. */
export function GameMatchmakingPoolValues({ mode, disabled, save, help }: Props) {
    const { t } = useTranslation();
    const [editing, setEditing] = useState<PoolValueField | null>(null);
    const [draft, setDraft] = useState("");
    const [error, setError] = useState("");

    return <>
        {fields.map(([field, label]) => {
            const id = `game-matchmaking-summary-${field}`;
            const values = mode[field] ?? [];
            return <div id={`${id}-row`} key={field} className="min-w-0 [&_.inline-edit-field-editor-inputs]:flex-initial">
                <InlineEditField id={id} label={t(`matchmaking.${label}`)}
                    display={<span id={`${id}-values`} className="break-all font-mono">{values.join(", ")}</span>}
                    labelAddon={help(id, t(`matchmaking.${label}`), field)}
                    disabled={disabled || (!!editing && editing !== field)}
                    onEdit={() => { setEditing(field); setDraft(values.join(", ")); setError(""); }}
                    onCancel={() => { setEditing(null); setError(""); }}
                    onSave={async () => {
                        const next = parseValues(draft);
                        if (!next) {
                            setError(t("matchmaking.poolValuesInvalid", { max: maxValues }));
                            return false;
                        }
                        const saved = next.join(",") === values.join(",") || await save(field, next);
                        if (saved) setEditing(null);
                        return saved;
                    }}
                    editor={<input id={`${id}-input`} type="text" value={draft} autoFocus aria-label={t(`matchmaking.${label}`)}
                        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
                        placeholder="default, eu, asia"
                        className="h-9 w-56 max-w-full rounded-md border border-input bg-background px-2 font-mono text-sm"
                        onChange={event => { setDraft(event.target.value); setError(""); }}/>}/>
                {editing === field && error && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
            </div>;
        })}
    </>;
}
