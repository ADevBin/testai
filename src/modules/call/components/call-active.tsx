// src/modules/call/components/call-active.tsx
"use client";

import { CallControls, SpeakerLayout } from "@stream-io/video-react-sdk";
import { BotIcon, CheckCircleIcon, ClockIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface Props {
  meetingName: string;
  onLeave: () => void;
  agentCountdown: number | null;
  agentJoined: boolean;
  timeLeft: number | null;
  maxDuration: number;
  isPremium: boolean;
}

export const CallActive = ({
  meetingName,
  onLeave,
  agentCountdown,
  agentJoined,
  timeLeft,
  maxDuration,
  isPremium,
}: Props) => {
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const isWarning = timeLeft !== null && timeLeft <= 60; // last 60 seconds
  const progressPercent =
    timeLeft !== null ? ((maxDuration - timeLeft) / maxDuration) * 100 : 0;

  return (
    <div className="flex flex-col justify-between p-4 h-full text-white">

      {/* ── Top bar ──────────────────────────────────────────────────── */}
      <div className="bg-[#101213] rounded-full p-2 flex items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center justify-center p-1 bg-white/10 rounded-full w-fit"
          >
            <Image src="/logo.svg" alt="Logo" width={22} height={22} />
          </Link>
          <h4 className="text-base">{meetingName}</h4>
        </div>

        {/* Meeting timer */}
        {timeLeft !== null && (
          <div
            className={`flex items-center gap-1.5 text-sm font-mono px-3 py-1 rounded-full ${
              isWarning
                ? "bg-red-500/30 text-red-300 animate-pulse"
                : "bg-white/10 text-white/80"
            }`}
          >
            <ClockIcon className="size-3.5" />
            <span>{formatTime(timeLeft)}</span>
            <span className="text-white/50 text-xs">
              / {formatTime(maxDuration)}
            </span>
          </div>
        )}
      </div>

      {/* ── Agent joining notification ────────────────────────────────── */}
      {agentCountdown !== null && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50">
          <div className="flex items-center gap-3 bg-[#1a1d1e]/90 backdrop-blur-sm border border-white/10 rounded-xl px-5 py-3 shadow-lg">
            <div className="size-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
              <BotIcon className="size-4 text-indigo-400 animate-pulse" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Agent joining...</p>
              <p className="text-xs text-white/50">
                Ready in {agentCountdown} second{agentCountdown !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="size-8 rounded-full border-2 border-indigo-400/30 flex items-center justify-center">
              <span className="text-indigo-400 font-mono text-sm font-bold">
                {agentCountdown}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── Agent joined success message ──────────────────────────────── */}
      {agentJoined && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50">
          <div className="flex items-center gap-2 bg-green-500/20 border border-green-500/30 rounded-xl px-5 py-3 shadow-lg">
            <CheckCircleIcon className="size-4 text-green-400" />
            <p className="text-sm font-medium text-white">Agent has joined!</p>
          </div>
        </div>
      )}

      {/* ── Video layout ──────────────────────────────────────────────── */}
      <SpeakerLayout />

      {/* ── Bottom bar ───────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        {/* Progress bar for meeting duration */}
        {timeLeft !== null && (
          <div className="px-2">
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  isWarning ? "bg-red-400" : "bg-indigo-400"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {isWarning && (
              <p className="text-center text-xs text-red-400 mt-1">
                Meeting ends in {formatTime(timeLeft)}{" "}
                {!isPremium && "· Upgrade to Pro for longer meetings"}
              </p>
            )}
          </div>
        )}

        <div className="bg-[#101213] rounded-full px-4">
          <CallControls onLeave={onLeave} />
        </div>
      </div>
    </div>
  );
};