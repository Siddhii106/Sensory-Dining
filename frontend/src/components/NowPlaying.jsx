import { Pause, Play, SkipBack, SkipForward } from "lucide-react";

function TransportButton({ label, onClick, disabled, children }) {
    return (
        <button 
            type="button"
            aria-label={label}
            onClick={onClick}
            disabled={disabled}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-800 text-slate-300 motion-safe:transition-all motion-safe:duration-200hover:border-gold/60 hover:text-gold-soft motion-safe:active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 disabled:cursor-not-allowed disabled:opacity-40"
        >
            {children}
        </button>
    );
}

export default function NowPlaying({
    track,
    isPlaying,
    trackIndex,
    onPlayPause,
    trackCount,
    remainingLabel,
    disabled,
    onNext,
    onPrevious,
}) {
    return (
        <section
            aria-label="Now playing"
            className = "mx-auto flex w-full max-w-md flex-col items-center gap-10 text-center"
        >
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                Meal timer
                <span className="ml-2 tabular-nums text-gold-soft">{remainingLabel}</span>
            </p>
        
            <div aria-live="polite" className="min-h-[72px] space-y-2">
                <h2 className="text-2xl font-semibold text-slate-100">
                    {track ? track.name : "Your soundtrack is ready!"}
                </h2>
                <p className="text-sm text-slate-400">{track ? track.artist : "Press play to begin"}</p>
                {trackCount > 0 && (
                    <p className="text-[11px] uppercase tracking-widest text-slate-500">
                        Track {Math.min(trackIndex + 1, trackCount)} of {trackCount}
                    </p>
                )}
            </div>

            <div className="flex items-center gap-8">
                <TransportButton
                    label="Previous track"
                    onClick={onPrevious}
                    disabled={disabled || trackIndex === 0}
                >
                    <SkipBack className="h-5 w-5" fill="currentColor" aria-hidden="true" />
                </TransportButton>

                <button
                    type="button"
                    aria-label={isPlaying ? "Pause" : "Play"}
                    onClick={onPlayPause}
                    disabled={disabled}
                    className="flex h-20 w-20 items-center justify-center rounded-full bg-gold text-obsidian shadow-glow hover:bg-gold-soft motion-safe:transition-transform motion-safe:duration-200 motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-gold/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isPlaying ? (
                        <Pause className="h-8 w-8" fill="currentColor" aria-hidden="true" />
                    ) : (
                        <Play className="h-8 w-8 translate-x-0.5" fill="currentColor" aria-hidden="true" />
                    )}
                </button>

                <TransportButton label="Next track" onClick={onNext} disabled={disabled || trackCount === 0}>
                    <SkipForward className="h-5 w-5" fill="currentColor" aria-hidden="true" />
                </TransportButton>
            </div>
        </section>
    );
}