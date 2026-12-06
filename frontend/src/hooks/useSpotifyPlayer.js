// src/hooks/useSpotifyPlayer.js
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const SDK_URL = "https://sdk.scdn.co/spotify-player.js";
const PLAYER_API = "https://api.spotify.com/v1/me/player";

/** Loads the Spotify Web Playback SDK once, even across remounts. */
function loadSpotifySdk() {
  if (window.Spotify) return Promise.resolve();
  if (!window.__spotifySdkReady) {
    window.__spotifySdkReady = new Promise((resolve) => {
      window.onSpotifyWebPlaybackSDKReady = resolve;
      const script = document.createElement("script");
      script.src = SDK_URL;
      script.async = true;
      document.body.appendChild(script);
    });
  }
  return window.__spotifySdkReady;
}

/**
 * @param {object}   options
 * @param {boolean}  options.enabled         Connect only while a playlist session is active.
 * @param {Function} options.getAccessToken  Returns the Spotify OAuth token synchronously.
 * @param {Function} options.onTrackEnded    Called when the current track's time runs out.
 */
export function useSpotifyPlayer({ enabled, getAccessToken, onTrackEnded }) {
  const [deviceId, setDeviceId] = useState(null);
  const [error, setError] = useState(null);

  const playerRef = useRef(null);
  const deviceIdRef = useRef(null);
  const tokenRef = useRef(getAccessToken);
  const endedRef = useRef(onTrackEnded);
  const endTimerRef = useRef(null);
  const loadedUriRef = useRef(null);
  const pausedRef = useRef(false);
  const remainingMsRef = useRef(0);

  // Keep the latest callbacks without re-creating the player.
  useEffect(() => {
    tokenRef.current = getAccessToken;
    endedRef.current = onTrackEnded;
  });

  // Create and connect the player while enabled.
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;

    loadSpotifySdk().then(() => {
      if (cancelled) return;

      const player = new window.Spotify.Player({
        name: "Sensory Dining",
        volume: 0.8,
        getOAuthToken: (callback) => callback(tokenRef.current()),
      });

      player.addListener("ready", ({ device_id }) => {
        deviceIdRef.current = device_id;
        setDeviceId(device_id);
      });
      player.addListener("not_ready", () => {
        deviceIdRef.current = null;
        setDeviceId(null);
      });
      ["initialization_error", "authentication_error", "account_error", "playback_error"].forEach(
        (event) => player.addListener(event, ({ message }) => setError(message))
      );

      player.connect();
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      clearTimeout(endTimerRef.current);
      playerRef.current?.disconnect();
      playerRef.current = null;
      deviceIdRef.current = null;
      loadedUriRef.current = null;
      pausedRef.current = false;
      setDeviceId(null);
    };
  }, [enabled]);

  /** Sends a Spotify Web API command targeting this browser's player. */
  const callPlayer = useCallback(async (endpoint, body) => {
    const id = deviceIdRef.current;
    if (!id) throw new Error("Spotify player is not ready yet.");

    const response = await fetch(
      `${PLAYER_API}/${endpoint}?device_id=${encodeURIComponent(id)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${tokenRef.current()}`,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      }
    );

    if (!response.ok) {
      throw new Error(`Playback request failed (${response.status}).`);
    }
  }, []);

  const scheduleTrackEnd = useCallback((ms) => {
    clearTimeout(endTimerRef.current);
    endTimerRef.current = setTimeout(() => endedRef.current?.(), ms + 250);
  }, []);

  /** Starts a track, or resumes it if it is already loaded and paused. */
  const play = useCallback(
    async (track) => {
      if (loadedUriRef.current === track.uri) {
        if (!pausedRef.current) return;      // already playing this track
        await callPlayer("play");            // resume where it stopped
      } else {
        await callPlayer("play", { uris: [track.uri] });
        loadedUriRef.current = track.uri;
        remainingMsRef.current = track.duration_ms;
      }
      pausedRef.current = false;
      scheduleTrackEnd(remainingMsRef.current);
    },
    [callPlayer, scheduleTrackEnd]
  );

  /** Pauses playback and remembers how much of the track is left. */
  const pause = useCallback(async () => {
    // Nothing loaded or already paused: nothing to do.
    if (!loadedUriRef.current || pausedRef.current) return;

    clearTimeout(endTimerRef.current);
    const state = await playerRef.current?.getCurrentState();
    if (state) {
      remainingMsRef.current = Math.max(0, state.duration - state.position);
    }
    pausedRef.current = true;
    await callPlayer("pause");
  }, [callPlayer]);

  const ready = deviceId !== null;

  return useMemo(() => ({ ready, error, play, pause }), [ready, error, play, pause]);
}