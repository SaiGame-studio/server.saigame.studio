/**
 * Tabs inside a static tutorial article. The markdown marks each tab with an HTML comment, so renderers
 * without tab support (the server-rendered view for crawlers) still show every tab's content in order:
 *
 *   intro shown above the tabs
 *   <!-- tab: git | Install from GitHub -->
 *   ...
 *   <!-- tab: release | Download a release -->
 *   ...
 *   <!-- /tabs -->
 *   content shown below the tabs
 */
export type MarkdownTab = { key: string; label: string; body: string };
export type MarkdownTabs = { before: string; tabs: MarkdownTab[]; after: string };

const TAB_MARKER = /^<!--\s*tab:\s*([a-z0-9-]+)\s*\|\s*(.+?)\s*-->\s*$/gm;
const END_MARKER = /^<!--\s*\/tabs\s*-->\s*$/m;

/** Splits the article into the text before the tabs, the tabs and the text after them; null when it has no tabs. */
export function splitMarkdownTabs(md: string): MarkdownTabs | null {
    const markers = [...md.matchAll(TAB_MARKER)];
    if (markers.length === 0)
        return null;
    const end = END_MARKER.exec(md);
    const tabsEnd = end && end.index > (markers[markers.length - 1].index ?? 0) ? end.index : md.length;
    const tabs = markers.map((marker, i) => {
        const start = (marker.index ?? 0) + marker[0].length;
        const stop = i + 1 < markers.length ? markers[i + 1].index ?? tabsEnd : tabsEnd;
        return { key: marker[1], label: marker[2], body: md.slice(start, stop).trim() };
    });
    return {
        before: md.slice(0, markers[0].index).trim(),
        tabs,
        after: end && tabsEnd === end.index ? md.slice(end.index + end[0].length).trim() : "",
    };
}
