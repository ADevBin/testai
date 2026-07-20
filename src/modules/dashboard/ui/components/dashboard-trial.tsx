import { useQuery } from "@tanstack/react-query";
import { RocketIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useTRPC } from "@/trpc/client";

import {
  MAX_FREE_AGENTS,
  MAX_FREE_MEETINGS,
} from "@/modules/premium/constants";

export const DashboardTrial = () => {
  const trpc = useTRPC();
  const pathname = usePathname();
  const { data, refetch } = useQuery(trpc.premium.getFreeUsage.queryOptions());

  // DashboardTrial lives inside the shared (dashboard) layout, so it does
  // NOT remount on client-side navigation between sibling routes (e.g.
  // /upgrade/success -> /). Re-run the query on every route change so the
  // sidebar always reflects the current plan instead of stale cached data.
  useEffect(() => {
    refetch();
  }, [pathname, refetch]);

  if (!data) return null;

  return (
    <div className="border border-border/10 rounded-lg w-full bg-white/5 flex flex-col gap-y-2">
      <div className="p-3 flex flex-col gap-y-4">
        <div className="flex items-center gap-2">
          <RocketIcon className="size-4" />
          <p className="text-sm font-medium">Free Trial</p>
        </div>
        <div className="flex flex-col gap-y-2">
          <p className="text-xs">
            {data.agentCount} / {MAX_FREE_AGENTS} Agents
          </p>
          <Progress value={(data.agentCount / MAX_FREE_AGENTS) * 100} />
        </div>
        <div className="flex flex-col gap-y-2">
          <p className="text-xs">
            {data.meetingCount} / {MAX_FREE_MEETINGS} Meetings
          </p>
          <Progress value={(data.meetingCount / MAX_FREE_MEETINGS) * 100} />
        </div>
      </div>
      <Button
        asChild
        className="bg-transparent border-t border-border/10 hover:bg-white/10 rounded-t-none"
      >
        <Link href="/upgrade">Upgrade</Link>
      </Button>
    </div>
  );
};