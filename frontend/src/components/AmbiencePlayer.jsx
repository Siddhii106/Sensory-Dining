// src/components/AmbiencePlayer.jsx
import { useCallback, useEffect, useState } from "react";
import NowPlaying from "./NowPlaying";
import { useSpotifyPlayer } from "../hooks/useSpotifyPlayer";
import { formatDuration, useMealCountdown } from "../hooks/useMealCountdown";
import { sendAmbienceControl } from "../api/ambience";

export default function AmbiencePlayer({ orderId, token, getSpotifyToken, initialSession }) {
  const [session, setSession] = useState(initialSession);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const remainingMs = useMealCountdown(session.remaining_ms);
  const mealComplete = remainingMs === 0;
  const isPlaying = session.playback_state === "playing" && !mealComplete;

  /** Every user action goes to the server first. The server state is the source of truth. */
  const sendControl = useCallback(
    async (action) => {
      setBusy(true);
      setError(null);
      try {
        setSession(await sendAmbienceControl(orderId, action, token));
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    },
    [orderId, token]
  );

  const { ready: playerReady, error: playerError, play, pause } = useSpotifyPlayer({
    enabled: session.audio_mode === "playlist",
    getAccessToken: getSpotifyToken,
    onTrackEnded: () => sendControl("next"), // auto-advance when the track's time runs out
  });

  // Single sync path: whenever the server state or player readiness changes,
  // make Spotify match it. This also covers first load and page refresh.
  useEffect(() => {
    if (session.audio_mode !== "playlist" || !playerReady) return;
    const shouldPlay = isPlaying && session.current_track !== null;
    const action = shouldPlay ? play(session.current_track) : pause();
    action.catch((err) => setError(err.message));
  }, [session, playerReady, isPlaying, play, pause]);

  return (
    <div className="min-h-screen bg-obsidian px-6 py-16">
      <NowPlaying
        track={session.current_track}
        isPlaying={isPlaying}
        trackIndex={session.track_index}
        trackCount={session.track_count}
        remainingLabel={mealComplete ? "Complete" : formatDuration(remainingMs)}
        disabled={busy || mealComplete}
        onPlayPause={() => sendControl(isPlaying ? "pause" : "play")}
        onNext={() => sendControl("next")}
        onPrevious={() => sendControl("previous")}
      />

      {(error || playerError) && (
        <p role="alert" className="mt-8 text-center text-sm text-red-400">
          {error ?? playerError}
        </p>
      )}

      {session.audio_mode === "playlist" && !playerReady && !playerError && (
        <p className="mt-8 text-center text-xs text-slate-500">Connecting to Spotify…</p>
      )}
    </div>
  );
}