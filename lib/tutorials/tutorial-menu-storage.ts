/**
 * Remembers, in localStorage, where the reader was in the static Learning Center tabs (Tutorials, Lua Script, Tips):
 * the last tab, the last article of each tab and the menu groups left open. Browser only; every call is a no-op on the server.
 */

const STORAGE_KEY = "tutorials-menu-state";

interface SectionState {
    slug?: string;
    openGroups?: string[];
}

interface TutorialMenuState {
    /** Path of the static tab opened last, e.g. "guides". */
    lastSection?: string;
    sections?: Record<string, SectionState>;
}

function readState(): TutorialMenuState {
    if (typeof window === "undefined")
        return {};
    try {
        const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
        return parsed && typeof parsed === "object" ? parsed : {};
    }
    catch {
        return {};
    }
}

function writeState(update: (state: TutorialMenuState) => void): void {
    if (typeof window === "undefined")
        return;
    const state = readState();
    update(state);
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
    catch {
        // Storage full or blocked: the menu still works, it is just not remembered.
    }
}

function sectionState(state: TutorialMenuState, sectionPath: string): SectionState {
    state.sections ??= {};
    return (state.sections[sectionPath] ??= {});
}

export function getLastTutorialSection(): string | null {
    return readState().lastSection ?? null;
}

export function getLastTutorialArticle(sectionPath: string): string | null {
    return readState().sections?.[sectionPath]?.slug ?? null;
}

/** Saves the opened tab and, when given, its opened article. */
export function saveTutorialPosition(sectionPath: string, slug: string | null): void {
    writeState((state) => {
        state.lastSection = sectionPath;
        if (slug)
            sectionState(state, sectionPath).slug = slug;
    });
}

export function isTutorialGroupOpen(sectionPath: string, groupKey: string): boolean {
    return readState().sections?.[sectionPath]?.openGroups?.includes(groupKey) ?? false;
}

export function saveTutorialGroupOpen(sectionPath: string, groupKey: string, open: boolean): void {
    writeState((state) => {
        const section = sectionState(state, sectionPath);
        const groups = new Set(section.openGroups ?? []);
        if (open)
            groups.add(groupKey);
        else
            groups.delete(groupKey);
        section.openGroups = [...groups];
    });
}
