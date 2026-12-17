"use client";

import { useState, type ReactNode } from "react";
import { Loader2, Pencil, Save, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/use-translation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Props = {
    id: string;
    label: string;
    /** Optional control shown right of the label, such as a help button. */
    labelAddon?: ReactNode;
    /** The value shown as plain text when not editing. */
    display: ReactNode;
    disabled?: boolean;
    /** Called when the Pencil is clicked, to reset the editor's draft to the current value. */
    onEdit: () => void;
    onCancel?: () => void;
    /** The input(s) shown while editing. */
    editor: ReactNode;
    /** Saves the draft; resolves true to close the editor. */
    onSave: () => Promise<boolean>;
};

/** A labelled value shown as text, with a Pencil that swaps it for an editor with Save / Cancel. */
export function InlineEditField({ id, label, labelAddon, display, disabled, onEdit, editor, onSave, onCancel }: Props) {
    const { t } = useTranslation();
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    const close = () => {
        setEditing(false);
        requestAnimationFrame(() => document.getElementById(`${id}-edit`)?.focus());
    };

    const cancel = () => {
        if (saving) return;
        onCancel?.();
        close();
    };

    const save = async () => {
        setSaving(true);
        try {
            if (await onSave()) {
                close();
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <div id={`${id}-field`} className="inline-edit-field group space-y-2">
            {labelAddon
                ? <div id={`${id}-label-row`} className="flex items-center gap-1">
                    <Label id={`${id}-label`} className="inline-edit-field-label">{label}</Label>{labelAddon}
                </div>
                : <Label id={`${id}-label`} className="inline-edit-field-label">{label}</Label>}
            {editing ? (
                <div id={`${id}-editor`} className="inline-edit-field-editor flex items-start gap-1"
                    onKeyDown={event => {
                        if (onCancel && event.key === "Escape") {
                            event.stopPropagation();
                            cancel();
                        }
                    }}>
                    <div id={`${id}-editor-inputs`} className="inline-edit-field-editor-inputs min-w-0 flex-1 space-y-2">{editor}</div>
                    <Button id={`${id}-save`} type="button" aria-label={`${t("common.save")} ${label}`} size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={() => void save()} disabled={saving}>
                        {saving ? <Loader2 id={`${id}-save-icon`} className="h-4 w-4 animate-spin"/> : <Save id={`${id}-save-icon`} className="h-4 w-4"/>}
                    </Button>
                    <Button id={`${id}-cancel`} type="button" aria-label={`${t("common.cancel")} ${label}`} size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={cancel} disabled={saving}>
                        <X id={`${id}-cancel-icon`} className="h-4 w-4"/>
                    </Button>
                </div>
            ) : (
                <div id={`${id}-view`} className="inline-edit-field-view flex min-h-9 items-center gap-1">
                    <span id={`${id}-value`} className="inline-edit-field-value min-w-0 truncate text-sm">{display}</span>
                    <Button
                        id={`${id}-edit`} type="button" aria-label={`${t("common.edit")} ${label}`}
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 shrink-0 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 focus-visible:!opacity-100 [@media(hover:none)]:!opacity-100"
                        onClick={() => {
                            onEdit();
                            setEditing(true);
                        }}
                        disabled={disabled}
                    >
                        <Pencil id={`${id}-edit-icon`} className="h-4 w-4"/>
                    </Button>
                </div>
            )}
        </div>
    );
}
