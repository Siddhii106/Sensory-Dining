// src/pages/PostCheckoutAmbience.jsx
import { useEffect, useState } from "react";
import VibeMixer from "../components/VibeMixer";
import AmbiencePlayer from "../components/AmbiencePlayer";
import { createAmbienceSession, getAmbienceSession } from "../api/ambience";

/**
 * Flow:
 *  1. On load, check whether this order already has a session (e.g. after a refresh).
 *  2. If it does, go straight to the player. If not, show the Vibe Mixer.
 *  3. Submitting the mixer creates the session, which starts the meal timer.
 */
export default function PostCheckoutAmbience({ orderId, token, getSpotifyToken }) {
  const [phase, setPhase] = useState("loading"); // "loading" | "mixer" | "player"
  const [session, setSession] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getAmbienceSession(orderId, token)
      .then((existing) => {
        if (cancelled) return;
        if (existing) {
          setSession(existing);
          setPhase("player");
        } else {
          setPhase("mixer");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setPhase("mixer");
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, token]);

  async function handleSubmit(vibe) {
    setIsSubmitting(true);
    setError(null);
    try {
      const created = await createAmbienceSession(orderId, vibe, token);
      setSession(created);
      setPhase("player");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (phase === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian text-sm text-slate-400">
        Preparing your soundtrack…
      </div>
    );
  }

  if (phase === "player") {
    return (
      <AmbiencePlayer
        key={orderId}
        orderId={orderId}
        token={token}
        getSpotifyToken={getSpotifyToken}
        initialSession={session}
      />
    );
  }

  return (
    <div className="min-h-screen bg-obsidian px-6 py-12">
      <VibeMixer onSubmit={handleSubmit} isSubmitting={isSubmitting} />
      {error && (
        <p role="alert" className="mt-6 text-center text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}