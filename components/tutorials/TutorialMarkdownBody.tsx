"use client";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { preprocessImgSize } from "@/lib/tutorials/markdown";
import { tutorialMarkdownComponents } from "@/lib/tutorials/markdown-components";
import { splitMarkdownTabs } from "@/lib/tutorials/markdown-tabs";

const TAB_PARAM = "tab";

function Markdown({ body }: { body: string }) {
    return (<ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={tutorialMarkdownComponents}>{preprocessImgSize(body)}</ReactMarkdown>);
}

/** A static tutorial article body; tab markers (see markdown-tabs.ts) become tabs kept in the `tab` URL query parameter. */
export function TutorialMarkdownBody({ id, body }: { id: string; body: string }) {
    const split = splitMarkdownTabs(body);
    const firstTab = split?.tabs[0]?.key ?? "";
    const [activeTab, setActiveTab] = useState(firstTab);

    useEffect(() => {
        const requested = new URLSearchParams(window.location.search).get(TAB_PARAM);
        setActiveTab(split?.tabs.some((tab) => tab.key === requested) ? requested! : firstTab);
        // Read the URL once per article body.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [body]);

    if (!split)
        return <Markdown body={body}/>;

    const changeTab = (tab: string) => {
        setActiveTab(tab);
        const url = new URL(window.location.href);
        if (tab === firstTab)
            url.searchParams.delete(TAB_PARAM);
        else
            url.searchParams.set(TAB_PARAM, tab);
        window.history.replaceState(window.history.state, "", url);
    };

    return (<>
      {split.before && <Markdown body={split.before}/>}
      <Tabs id={`${id}-tabs`} value={activeTab} onValueChange={changeTab} className="my-4">
        <TabsList id={`${id}-tabs-list`} className="h-auto flex-wrap">
          {split.tabs.map((tab) => (<TabsTrigger key={tab.key} id={`${id}-tab-${tab.key}`} value={tab.key}>{tab.label}</TabsTrigger>))}
        </TabsList>
        {split.tabs.map((tab) => (<TabsContent key={tab.key} id={`${id}-tab-${tab.key}-content`} value={tab.key}>
            <Markdown body={tab.body}/>
          </TabsContent>))}
      </Tabs>
      {split.after && <Markdown body={split.after}/>}
    </>);
}
