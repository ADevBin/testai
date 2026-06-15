// src/modules/call/components/call-ui.tsx
"use client";

import {
  AGENT_JOIN_DELAY_SECONDS,
  FREE_MEETING_DURATION_SECONDS,
  PRO_MEETING_DURATION_SECONDS,
} from "@/modules/premium/constants";
import { StreamTheme, useCall } from "@stream-io/video-react-sdk";
import { useEffect, useRef, useState } from "react";
import { CallActive } from "./call-active";
import { CallEnded } from "./call-ended";
import { CallLobby } from "./call-lobby";

interface Props {
  meetingName: string;
  isPremium: boolean; // pass this from the parent
}

export const CallUi = ({ meetingName, isPremium }: Props) => {
  const call = useCall();
  const [show, setShow] = useState<"lobby" | "call" | "ended">("lobby");
  const [agentCountdown, setAgentCountdown] = useState<number | null>(null);
  const [agentJoined, setAgentJoined] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const durationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const maxDuration = isPremium
    ? PRO_MEETING_DURATION_SECONDS
    : FREE_MEETING_DURATION_SECONDS;

  // Agent join countdown after user joins
  const startAgentCountdown = () => {
    let count = AGENT_JOIN_DELAY_SECONDS;
    setAgentCountdown(count);
    setAgentJoined(false);

    const interval = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(interval);
        setAgentCountdown(null);
        setAgentJoined(true);
        // Hide "agent joined" message after 3 seconds
        setTimeout(() => setAgentJoined(false), 3000);
      } else {
        setAgentCountdown(count);
      }
    }, 1000);
  };

  // Meeting duration timer
  const startDurationTimer = () => {
    setTimeLeft(maxDuration);
    durationTimerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(durationTimerRef.current!);
          // Auto end call when time runs out
          if (call) {
            call.endCall();
            setShow("ended");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleJoin = async () => {
    if (!call) return;
    await call.join();
    setShow("call");
    startAgentCountdown();
    startDurationTimer();
  };

  const handleLeave = async () => {
    if (!call) return;
    if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    call.endCall();
    setShow("ended");
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    };
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <StreamTheme className="h-full">
      {show === "lobby" && <CallLobby onJoin={handleJoin} />}
      {show === "call" && (
        <CallActive
          meetingName={meetingName}
          onLeave={handleLeave}
          agentCountdown={agentCountdown}
          agentJoined={agentJoined}
          timeLeft={timeLeft}
          maxDuration={maxDuration}
          isPremium={isPremium}
        />
      )}
      {show === "ended" && <CallEnded />}
    </StreamTheme>
  );
};