"use client";

import {
  Call,
  StreamCall,
  StreamVideo,
  StreamVideoClient
} from "@stream-io/video-react-sdk";
import { Loader } from "lucide-react";
import { useEffect, useState } from "react";

import { useTRPC } from "@/trpc/client";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
//node_modules\@stream-io\video-react-sdk\dist\css\styles.css
import "@stream-io/video-react-sdk/dist/css/styles.css";
import { CallUi } from "./call-ui";

interface Props {
  meetingId: string;
  meetingName: string;
  userId: string;
  userName: string;
  userImage: string;
}

export default function CallConnect({
  meetingId,
  meetingName,
  userId,
  userName,
  userImage,
}: Props) {
  const trpc = useTRPC();
  const { data: currentSubscription } = useSuspenseQuery(
    trpc.premium.getCurrentSubscription.queryOptions()
  );
  const isPremium = !!currentSubscription;
  const { mutateAsync: generateToken } = useMutation(
    trpc.meetings.generateToken.mutationOptions(),
  );

  const [client, setClient] = useState<StreamVideoClient>();

  useEffect(() => {
    const _client = new StreamVideoClient({
      apiKey: process.env.NEXT_PUBLIC_STREAM_VIDEO_API_KEY!,
      user: {
        id: userId,
        name: userName,
        image: userImage,
      },
      tokenProvider: generateToken,
    });
    setClient(_client);

    return () => {
      _client.disconnectUser();
      setClient(undefined);
    };
  }, [userId, userName, userImage, generateToken]);

  const [call, setCall] = useState<Call>();

  useEffect(() => {
    if (!client) return;

    const _call = client.call("default", meetingId);
    _call.camera.disable();
    _call.microphone.disable();

    setCall(_call);

    return () => {
      // FIX: don't call endCall() on cleanup — endCall() terminates the
      // entire Stream call server-side (including the AI agent connection
      // set up via the webhook). React Strict Mode double-invokes effects
      // in dev, so this was ending the call before it ever properly started.
      // Just clear local state; call.leave() / call.endCall() should only
      // happen via explicit user action (handleLeave in call-ui.tsx) or
      // the webhook's session_participant_left handler.
      setCall(undefined);
    };
  }, [client, meetingId]);

  if (!client || !call)
    return (
      <div className="flex h-screen items-center justify-center bg-radial from-sidebar-accent to-sidebar">
        <Loader className="size-6 text-white animate-spin" />
      </div>
    );

  return (
    <StreamVideo client={client}>
      <StreamCall call={call}>
        <CallUi
          meetingName={meetingName}
          isPremium={isPremium}
        />
      </StreamCall>
    </StreamVideo>
  );
}
