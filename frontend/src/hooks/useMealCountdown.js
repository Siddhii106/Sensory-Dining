import { useEffect, useState } from "react";

export function useMealCountdown(remainingMs) {
    const [anchor, setAnchor] = useState(() => ({
        source: remainingMs,
        endAt: Date.now() + remainingMs,
    }));
    const [, setTick] = useState(0);

    if (anchor.source !== remainingMs) {
        setAnchor({ source: remainingMs, endAt: Date.now() + remainingMs });
    }

    useEffect(() => {
        const id = setInterval(() => setTick((t) => t + 1), 1000);
        return () => clearInterval(id);
    }, []);

    return Math.max(0, anchor.endAt - Date.now());
}

export function formatDuration(ms) {
    const total = Math.ceil(ms / 1000);
    const hours = Math.floor(total / 3600);
    const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
    const seconds = String(total % 60).padStart(2, "0");
    return hours > 0 ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
}