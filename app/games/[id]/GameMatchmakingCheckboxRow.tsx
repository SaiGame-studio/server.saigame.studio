"use client";

import type { ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";

const labelClass = "flex h-6 items-center text-xs font-medium uppercase tracking-wide text-muted-foreground";

interface Props {
    /** Kebab-case base id; the row, label and checkbox ids are derived from it. */
    id: string;
    label: string;
    option: string;
    help: ReactNode;
    checked: boolean;
    disabled: boolean;
    onChange: (checked: boolean) => void;
}

/** One labelled mode setting with a single checkbox and its help panel trigger. */
export function GameMatchmakingCheckboxRow({ id, label, option, help, checked, disabled, onChange }: Props) {
    return (
        <div id={`${id}-row`} className="min-w-0 space-y-2">
            <div id={`${id}-label-row`} className="flex items-center gap-1">
                <span id={`${id}-label`} className={labelClass}>{label}</span>
                {help}
            </div>
            <div id={`${id}-control`} className="flex min-h-9 items-center gap-2">
                <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={value => onChange(value === true)}/>
                <label id={`${id}-text`} htmlFor={id} className="cursor-pointer text-sm font-semibold">{option}</label>
            </div>
        </div>
    );
}
