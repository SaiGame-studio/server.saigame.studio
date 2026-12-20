"use client";

import { BookOpen, Code2, Zap } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/lib/api-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { updateScript } from "@/lib/script-api";
import type { GameScript, ScriptType } from "@/types/script";

const types = {
    script: { key: "normal", Icon: Code2, color: "text-sky-800 dark:text-sky-300" },
    library: { key: "library", Icon: BookOpen, color: "text-violet-800 dark:text-violet-300" },
    event_script: { key: "event", Icon: Zap, color: "text-amber-800 dark:text-amber-300" },
} satisfies Record<ScriptType, { key: string; Icon: typeof Code2; color: string }>;

interface Props {
    id: string;
    script: GameScript;
    busy: boolean;
    dirty?: boolean;
    setBusy: (busy: boolean) => void;
    setError: (key: string) => void;
    onChange: (script: GameScript) => void;
}

export function ScriptTypeSelect({ id, script, busy, dirty, setBusy, setError, onChange }: Props) {
    const { locale } = useLanguage();
    const { t } = useTranslation(locale);
    const label = (key: string) => t("scripts.events." + key);
    const current = script.script_type;
    const eventScript = current === "event_script";

    async function convert(next: ScriptType) {
        if (busy || dirty || next === current) return;
        const warning = next === "event_script" ? "toEvent"
            : next === "library" ? (eventScript ? "eventToLibrary" : "toLibrary")
            : eventScript ? "toNormal" : "fromLibrary";
        if (!window.confirm(script.name + "\n" + label(warning))) return;
        setBusy(true);
        setError("");
        try {
            const result = await updateScript(script.game_id, script.id, { script_type: next });
            if (result.script_type !== next) throw new Error();
            onChange(result);
        } catch (err) {
            const status = err instanceof ApiError ? err.status : 0;
            // The API toast already explains why a library conversion was rejected.
            setError(next === "library" && status === 422 ? ""
                : script.is_library && status === 409 ? "libraryInUse" : "saveError");
        } finally {
            setBusy(false);
        }
    }

    if (!current || !types[current]) return null;
    const { Icon, color, key } = types[current];
    return (
        <Select value={current} disabled={busy || dirty} onValueChange={value => void convert(value as ScriptType)}>
            <SelectTrigger id={id} aria-label={label("type") + " " + script.name}
                title={dirty ? label("saveFirst") : label("type")}
                className={`h-6 w-24 shrink-0 justify-start gap-1 rounded px-1 py-0 text-xs font-medium hover:bg-muted [&>svg:last-child]:ml-auto [&>svg:last-child]:size-3 [&>svg:last-child]:shrink-0 ${locale === "ja" ? "w-28" : ""} ${color}`}>
                <Icon id={`${id}-icon`} aria-hidden className="size-3.5 shrink-0" />
                <SelectValue id={`${id}-value`}>{label(key)}</SelectValue>
            </SelectTrigger>
            <SelectContent id={`${id}-options`} className="min-w-36">
                {Object.entries(types).map(([value, option]) => (
                    <SelectItem id={`${id}-${option.key}`} key={value} value={value} textValue={label(option.key)}>
                        <span id={`${id}-${option.key}-label`} className={`flex items-center gap-2 text-xs font-medium ${option.color}`}>
                            <option.Icon id={`${id}-${option.key}-icon`} aria-hidden className="size-4" />
                            {label(option.key)}
                        </span>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
