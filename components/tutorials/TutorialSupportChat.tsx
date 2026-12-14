"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { SUPPORT_CHAT_OPEN_EVENT } from "@/components/support-chat-widget";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useCapabilities } from "@/hooks/use-capabilities";
import { getLoginUrl } from "@/lib/auth-redirect";
import { useTranslation } from "@/lib/i18n/use-translation";

export function TutorialSupportChat({ id, children }: { id: string; children: ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth();
    const { is_super_admin } = useCapabilities();
    const { t } = useTranslation();
    const pathname = usePathname();
    const [enabled, setEnabled] = useState(true);

    useEffect(() => {
        const receive = (event: Event) => setEnabled((event as CustomEvent<string>).detail !== "disabled");
        setEnabled(window.sessionStorage.getItem("support-chat-status") !== "disabled");
        window.addEventListener("support-chat-status", receive);
        return () => window.removeEventListener("support-chat-status", receive);
    }, []);

    if (isLoading || is_super_admin) return null;
    if (!enabled) return <span id={`${id}-unavailable`}>{t("tutorials.chatUnavailable")}</span>;
    if (!isAuthenticated) {
        return <Button id={id} className="not-prose" asChild>
            <Link id={`${id}-login`} href={getLoginUrl(pathname)}>{t("tutorials.loginToChat")}</Link>
        </Button>;
    }
    return <Button id={id} type="button" className="not-prose" aria-controls="support-chat-window"
        onClick={() => window.dispatchEvent(new CustomEvent(SUPPORT_CHAT_OPEN_EVENT))}>
        <MessageCircle id={`${id}-icon`} aria-hidden="true" className="size-4" />
        {children}
    </Button>;
}
