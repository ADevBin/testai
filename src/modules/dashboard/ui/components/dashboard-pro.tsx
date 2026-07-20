"use client";

import { useQuery } from "@tanstack/react-query";
import { CrownIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { Progress } from "@/components/ui/progress";
import { useTRPC } from "@/trpc/client";

export const DashboardPro = () => {
    const trpc = useTRPC();
    const pathname = usePathname();
    const { data, refetch } = useQuery(trpc.premium.getProUsage.queryOptions());

    // Same reasoning as DashboardTrial: this component persists across
    // client-side navigation within the shared dashboard layout, so it
    // won't naturally remount right after an upgrade. Refetch on every
    // route change to stay in sync with the actual DB state.
    useEffect(() => {
        refetch();
    }, [pathname, refetch]);

    if (!data) return null;

    return (
        <div className="border border-border/10 rounded-lg w-full bg-white/5 flex flex-col gap-y-2">
            <div className="p-3 flex flex-col gap-y-4">
                <div className="flex items-center gap-2">
                    <CrownIcon className="size-4" />
                    <p className="text-sm font-medium">Pro Plan</p>
                </div>
                <div className="flex flex-col gap-y-2">
                    <p className="text-xs">
                        {data.agentCount} / {data.maxAgents} Agents
                    </p>
                    <Progress value={(data.agentCount / data.maxAgents) * 100} />
                </div>
                <div className="flex flex-col gap-y-2">
                    <p className="text-xs">
                        {data.meetingCount} / {data.maxMeetings} Meetings
                    </p>
                    <Progress value={(data.meetingCount / data.maxMeetings) * 100} />
                </div>
                {typeof data.daysRemaining === "number" && (
                    <p className="text-xs text-muted-foreground">
                        {data.daysRemaining} day{data.daysRemaining === 1 ? "" : "s"} remaining
                    </p>
                )}
            </div>
        </div>
    );
};