import { GUIDES_SECTION } from "@/lib/tutorial-static-sections";
import { legacyLuaPaths } from "./legacy-lua-paths.mjs";

const LEGACY_LUA_PATHS = new Map(Object.entries(legacyLuaPaths));

/** Redirect published tutorial URLs that have moved to the static tabs. */
export function getLegacyTutorialDestination(path: string): string | null {
    const luaDestination = LEGACY_LUA_PATHS.get(path);
    if (luaDestination)
        return luaDestination;
    if (path === "basic")
        return "guides";
    const article = GUIDES_SECTION.articles.find((item) => path === `basic/${item.group}/${item.slug}`);
    return article ? `guides/${article.slug}` : null;
}
