"use client";
import { useEffect, useState } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GameNavButtons } from "@/components/GameNavButtons";
import { getGame } from "@/lib/game-api";
import { useTranslation } from "@/lib/i18n/use-translation";
import type { Game } from "@/types/game";
import { GameMatchmakingModesCard } from "../GameMatchmakingModesCard";
import { MatchmakingActivityTab } from "./MatchmakingActivityTab";

const MATCHMAKING_TABS = [
    { key: "modes", labelKey: "matchmaking.activity.tabModes" },
    { key: "activity", labelKey: "matchmaking.activity.tabActivity" },
] as const;
type MatchmakingTab = (typeof MATCHMAKING_TABS)[number]["key"];

function parseMatchmakingTab(value: string | null): MatchmakingTab {
    return MATCHMAKING_TABS.find((entry) => entry.key === value)?.key ?? "modes";
}

export default function GameMatchmakingPage() {
    const { id: gameId } = useParams<{ id: string }>();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tab = parseMatchmakingTab(searchParams.get("tab"));
    const { t } = useTranslation();
    const [game, setGame] = useState<Game | null>(null);

    useEffect(() => {
        let cancelled = false;
        getGame(gameId).then((g) => { if (!cancelled) setGame(g); }).catch(() => { });
        return () => { cancelled = true; };
    }, [gameId]);

    const selectTab = (next: string) => {
        router.replace(`${pathname}?tab=${parseMatchmakingTab(next)}`, { scroll: false });
    };

    return (<div id="game-matchmaking-page" className="container mx-auto px-4 py-4 sm:px-6 sm:py-6">
      <div id="game-matchmaking-breadcrumb-section" className="mb-2">
        <Breadcrumb id="game-matchmaking-breadcrumb">
          <BreadcrumbList id="game-matchmaking-breadcrumb-list" className="flex-nowrap overflow-x-auto whitespace-nowrap">
            <BreadcrumbItem id="game-matchmaking-breadcrumb-studios-item">
              <BreadcrumbLink id="game-matchmaking-breadcrumb-studios-link" href="/studios">{t("common.studios")}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator id="game-matchmaking-breadcrumb-studios-separator">/</BreadcrumbSeparator>
            <BreadcrumbItem id="game-matchmaking-breadcrumb-game-item">
              <BreadcrumbLink id="game-matchmaking-breadcrumb-game-link" href={`/games/${gameId}`}>{game?.name ?? gameId}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator id="game-matchmaking-breadcrumb-game-separator">/</BreadcrumbSeparator>
            <BreadcrumbItem id="game-matchmaking-breadcrumb-current-item">
              <span id="game-matchmaking-breadcrumb-current">{t("matchmaking.title")}</span>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div id="game-matchmaking-header" className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div id="game-matchmaking-header-primary" className="flex items-center gap-3">
          <Button id="game-matchmaking-back-btn" variant="outline" size="icon" onClick={() => router.push(`/games/${gameId}`)}>
            <ArrowLeft id="game-matchmaking-back-icon" className="h-4 w-4"/>
          </Button>
          <h1 id="game-matchmaking-title" className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <Swords id="game-matchmaking-title-icon" className="h-7 w-7 text-muted-foreground"/>
            {t("matchmaking.title")}
          </h1>
        </div>
        <GameNavButtons gameId={gameId} active="matchmaking"/>
      </div>

      <Tabs id="game-matchmaking-tabs" value={tab} onValueChange={selectTab}>
        <TabsList id="game-matchmaking-tab-list" className="mb-4 h-auto max-w-full flex-wrap justify-start">
          {MATCHMAKING_TABS.map(({ key, labelKey }) => (
            <TabsTrigger id={`game-matchmaking-tab-${key}`} key={key} value={key}>{t(labelKey)}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent id="game-matchmaking-tab-panel-modes" value="modes">
          <GameMatchmakingModesCard key={gameId} gameId={gameId}/>
        </TabsContent>
        <TabsContent id="game-matchmaking-tab-panel-activity" value="activity">
          {tab === "activity" && <MatchmakingActivityTab gameId={gameId}/>}
        </TabsContent>
      </Tabs>
    </div>);
}
