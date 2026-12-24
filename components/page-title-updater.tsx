"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SITE_NAME } from "@/lib/utils/site-config";
function formatPathToTitle(pathname: string): string {
    if (pathname === "/")
        return "Dashboard";
    const segments = pathname
        .split("/")
        .filter(Boolean)
        .filter((seg) => {
        // Skip dynamic ID segments (UUIDs, numeric IDs, etc.)
        if (/^[0-9a-f-]{8,}$/i.test(seg))
            return false;
        if (/^\d+$/.test(seg))
            return false;
        return true;
    });
    if (segments.length === 0)
        return "Dashboard";
    return segments
        .map((seg) => seg
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()))
        .join(" > ");
}
export function PageTitleUpdater() {
    const pathname = usePathname();
    useEffect(() => {
        // Public pages own their title through server metadata.
        if (["/tutorials", "/why-sai-server", "/download-sdk"].some((path) => pathname === path || pathname.startsWith(`${path}/`)))
            return;
        const title = `${formatPathToTitle(pathname)} | ${SITE_NAME}`;
        const apply = () => {
            if (document.title !== title) document.title = title;
        };
        apply();
        // Next.js may stream the default <title> of the root layout after this effect has run: set ours again.
        const observer = new MutationObserver(apply);
        observer.observe(document.head, { childList: true, subtree: true, characterData: true });
        return () => observer.disconnect();
    }, [pathname]);
    return null;
}
