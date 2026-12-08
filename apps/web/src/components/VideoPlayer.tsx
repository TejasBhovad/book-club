import { formatTimestamp, spokenRange, type NoteResponse, type PlaybackInput, type PlaybackState } from "@bookclub/shared";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { savePlayback, savePlaybackBeacon } from "@/lib/api";
import { RingSpinner } from "./Art";
import { isTypingTarget } from "@/lib/keys";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const SAVE_EVERY_MS = 3000;
const HIDE_AFTER_MS = 2000;

type ResumeNote = { kind: "resume"; at: number } | { kind: "finished" } | null;

export function VideoPlayer({
  bookId,
  src,
  title,
  notes,
  playback,
  onTime,
  onReady,
  onPlayback,
  onFirstPlay,
  onMarker,
  onLeave,
  registerSeek,
}: {
  bookId: string;
  src: string;
  title: string;
  notes: NoteResponse[];
  playback: PlaybackState | null;
  onTime: (seconds: number, duration: number) => void;
  onReady: () => void;
  /** Called with an optimistic state before the save, and the server's state after it. */
  onPlayback: (state: PlaybackState) => void;
  onFirstPlay: () => void;
  onMarker: (noteId: string) => void;
  /** Called once the final save on leaving the page has landed (or failed). */
  onLeave: () => void;
  registerSeek: (seek: (seconds: number, options?: { play?: boolean }) => void) => void;
}) {
  const shellRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const resumed = useRef(false);
  /** Saves start only after the reader plays or scrubs, so a page visit never overwrites progress with 0. */
  const engaged = useRef(false);
  const lastSent = useRef(-1);
  const furthest = useRef(playback?.furthestSec ?? 0);
  const completed = useRef(playback?.completed ?? false);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(playback && !playback.completed ? playback.positionSec : 0);
  const [duration, setDuration] = useState(playback?.durationSec ?? 0);
  const [buffered, setBuffered] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);
  const [speedMenu, setSpeedMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [idle, setIdle] = useState(false);
  const [activity, setActivity] = useState(0);
  const [resumeNote, setResumeNote] = useState<ResumeNote>(null);

  const markers = useMemo(() => cluster(notes), [notes]);

  // ---------- persistence ----------
  const persist = useCallback(
    (mode: "put" | "beacon" | "leave", options: { ended?: boolean } = {}) => {
      const video = videoRef.current;
      if (!video || !engaged.current || video.readyState < 1) return;
      const positionSec = video.currentTime;
      if (!Number.isFinite(positionSec) || positionSec < 0) return;
      const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : undefined;
      if (!options.ended && mode === "put" && Math.abs(positionSec - lastSent.current) < 0.25) return;
      lastSent.current = positionSec;

      const finished = options.ended === true || (durationSec !== undefined && positionSec >= durationSec - 1);
      furthest.current = Math.max(furthest.current, positionSec);
      completed.current = completed.current || finished;
      const body: PlaybackInput = {
        positionSec,
        ...(durationSec ? { durationSec } : {}),
        ...(finished ? { ended: true } : {}),
      };
      onPlayback({
        positionSec,
        durationSec: durationSec ?? null,
        furthestSec: furthest.current,
        completed: completed.current,
        updatedAt: new Date().toISOString(),
      });

      if (mode === "beacon") {
        savePlaybackBeacon(bookId, body);
        return;
      }
      const request = savePlayback(bookId, body, { keepalive: mode === "leave" });
      if (mode === "leave") void request.catch(() => {}).finally(onLeave);
      else void request.then(onPlayback).catch(() => {});
    },
    [bookId, onPlayback, onLeave],
  );
  const persistRef = useRef(persist);
  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => persistRef.current("put"), SAVE_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    const onHide = () => persistRef.current("beacon");
    const onVisibility = () => {
      if (document.visibilityState === "hidden") persistRef.current("beacon");
    };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
      persistRef.current("leave");
    };
  }, []);

  // ---------- controls visibility ----------
  useEffect(() => {
    if (!playing || speedMenu) return;
    const timer = window.setTimeout(() => setIdle(true), HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [playing, activity, speedMenu]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!resumeNote) return;
    const timer = window.setTimeout(() => setResumeNote(null), 4500);
    return () => window.clearTimeout(timer);
  }, [resumeNote]);

  // ---------- actions ----------
  const poke = () => {
    setIdle(false);
    setActivity((value) => value + 1);
  };

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) void video.play().catch(() => {});
    else video.pause();
  }, []);

  const seek = useCallback(
    (seconds: number, options: { play?: boolean } = {}) => {
      const video = videoRef.current;
      if (!video) return;
      const max = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : seconds;
      const next = Math.min(Math.max(0, seconds), max);
      engaged.current = true;
      video.currentTime = next;
      setTime(next);
      setEnded(false);
      onTime(next, video.duration || duration);
      poke();
      if (options.play) void video.play().catch(() => {});
    },
    [duration, onTime],
  );

  useEffect(() => {
    registerSeek(seek);
  }, [registerSeek, seek]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) video.volume = 0.6;
  }, []);

  const toggleFullscreen = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (shell.requestFullscreen) void shell.requestFullscreen().catch(() => {});
    else (videoRef.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void })?.webkitEnterFullscreen?.();
  }, []);

  // Keyboard: Space/K play, ←/→ ±5s, M mute, F fullscreen. Ignored while typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;
      const target = event.target as HTMLElement | null;
      const onControl = target?.closest("button, a, [role='slider'], [role='menu']");
      const video = videoRef.current;
      if (!video) return;
      if ((event.key === " " && !onControl) || event.key === "k" || event.key === "K") {
        event.preventDefault();
        togglePlay();
      } else if (event.key === "ArrowRight" && !target?.closest("[role='slider']")) {
        event.preventDefault();
        seek(video.currentTime + 5);
      } else if (event.key === "ArrowLeft" && !target?.closest("[role='slider']")) {
        event.preventDefault();
        seek(video.currentTime - 5);
      } else if (event.key === "m" || event.key === "M") {
        toggleMute();
      } else if (event.key === "f" || event.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [seek, toggleFullscreen, toggleMute, togglePlay]);

  const showControls = !idle || !playing || speedMenu;
  const percent = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;
  const bufferedPercent = duration > 0 ? Math.min(100, (buffered / duration) * 100) : 0;

  return (
    <section
      ref={shellRef}
      aria-label={`Intro video for ${title}`}
      className={`player group/player relative h-full w-full overflow-hidden bg-[#14110e] text-[#F6F1E7] select-none ${showControls ? "" : "is-idle"}`}
      onPointerMove={poke}
      onPointerDown={poke}
      onFocus={poke}
    >
      <video
        ref={videoRef}
        src={src}
        className="h-full w-full cursor-pointer object-contain"
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onLoadedMetadata={(event) => {
          const video = event.currentTarget;
          setDuration(video.duration);
          setLoading(false);
          setFailed(false);
          onReady();
          if (resumed.current || !playback) return;
          resumed.current = true;
          const finishedBefore = playback.completed && playback.positionSec >= video.duration - 1;
          if (finishedBefore) {
            // Finished last time: start from the top instead of parking on the last frame.
            setTime(0);
            onTime(0, video.duration);
            setResumeNote({ kind: "finished" });
          } else if (playback.positionSec > 0.5) {
            video.currentTime = playback.positionSec;
            setTime(playback.positionSec);
            onTime(playback.positionSec, video.duration);
            setResumeNote({ kind: "resume", at: playback.positionSec });
          }
        }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          setTime(video.currentTime);
          onTime(video.currentTime, video.duration || 0);
        }}
        onProgress={(event) => {
          const video = event.currentTarget;
          if (video.buffered.length > 0) setBuffered(video.buffered.end(video.buffered.length - 1));
        }}
        onPlay={() => {
          engaged.current = true;
          setPlaying(true);
          setEnded(false);
          setResumeNote(null);
          onFirstPlay();
          persistRef.current("put");
        }}
        onPause={() => {
          setPlaying(false);
          persistRef.current("put");
        }}
        onEnded={() => {
          setPlaying(false);
          setEnded(true);
          persistRef.current("put", { ended: true });
        }}
        onSeeked={() => persistRef.current("put")}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onVolumeChange={(event) => {
          setMuted(event.currentTarget.muted);
          setVolume(event.currentTarget.volume);
        }}
        onError={() => {
          setLoading(false);
          setFailed(true);
          onReady();
        }}
      />

      {/* Centre states */}
      {failed ? (
        <div className="absolute inset-0 grid place-items-center bg-[#14110e] p-6 text-center">
          <div>
            <p className="font-display text-[20px]">The video couldn't load</p>
            <p className="mt-1.5 text-[13px] text-[#F6F1E7]/70">Check your connection, then try again. Your notes still work.</p>
            <button
              type="button"
              className="player-pill mt-4"
              onClick={() => {
                setFailed(false);
                setLoading(true);
                videoRef.current?.load();
              }}
            >
              Try again
            </button>
          </div>
        </div>
      ) : loading || buffering ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status" aria-label="Loading video">
          <RingSpinner size={44} />
        </div>
      ) : ended ? (
        <div className="absolute inset-0 grid place-items-center bg-[rgba(20,17,14,0.55)] backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-3">
            <button type="button" className="player-big is-replay" aria-label="Watch again" onClick={() => seek(0, { play: true })}>
              <ReplayIcon size={26} />
            </button>
            <p className="text-[13px] font-medium text-[#F6F1E7]/85">Finished · watch again</p>
          </div>
        </div>
      ) : !playing ? (
        // Centred by a non-interactive wrapper, so the hover scale never fights a translate.
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <button type="button" className="player-big pointer-events-auto" aria-label="Play" onClick={togglePlay}>
            <PlayIcon size={26} />
          </button>
        </div>
      ) : null}

      {/* Resume pill */}
      {resumeNote ? (
        <div className="player-toast absolute top-3 left-3 flex items-center gap-1 rounded-full bg-[rgba(20,17,14,0.8)] py-1 pr-1 pl-3.5 text-[13px] backdrop-blur-md">
          <span>
            {resumeNote.kind === "resume" ? (
              <>
                Resuming at <span className="font-mono tabular">{formatTimestamp(resumeNote.at)}</span>
              </>
            ) : (
              "You've watched this one"
            )}
          </span>
          {resumeNote.kind === "resume" ? (
            <button type="button" className="h-8 rounded-full px-3 font-medium text-[#F6F1E7] hover:bg-white/10" onClick={() => { seek(0); setResumeNote(null); }}>
              Start over
            </button>
          ) : (
            <button type="button" className="h-8 rounded-full px-3 font-medium text-[#F6F1E7] hover:bg-white/10" onClick={() => seek(0, { play: true })}>
              Watch again
            </button>
          )}
        </div>
      ) : null}

      {/* Controls */}
      <div className="player-controls absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(10,9,8,0.85)] via-[rgba(10,9,8,0.45)] to-transparent px-3 pt-14 pb-2 sm:px-4 sm:pb-3">
        <Scrubber
          time={time}
          duration={duration}
          percent={percent}
          bufferedPercent={bufferedPercent}
          markers={markers}
          onSeek={(seconds) => seek(seconds)}
          onMarker={(marker) => {
            seek(marker.sec);
            const first = marker.notes[0];
            if (first) onMarker(first.id);
          }}
        />
        <div className="mt-1 flex items-center gap-0.5 sm:gap-1">
          <IconButton label={playing ? "Pause (K)" : "Play (K)"} onClick={togglePlay}>
            {playing ? <PauseIcon /> : <PlayIcon />}
          </IconButton>
          <IconButton label="Back 5 seconds" onClick={() => seek(time - 5)} className="hidden sm:grid">
            <SkipIcon dir="back" />
          </IconButton>
          <IconButton label="Forward 5 seconds" onClick={() => seek(time + 5)} className="hidden sm:grid">
            <SkipIcon dir="fwd" />
          </IconButton>
          <div className="group/vol flex items-center">
            <IconButton label={muted || volume === 0 ? "Unmute (M)" : "Mute (M)"} onClick={toggleMute}>
              <VolumeIcon level={muted ? 0 : volume} />
            </IconButton>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              aria-label="Volume"
              className="player-volume hidden sm:block"
              style={{ background: `linear-gradient(90deg, #F6F1E7 ${(muted ? 0 : volume) * 100}%, rgba(246,241,231,0.25) ${(muted ? 0 : volume) * 100}%)` }}
              onChange={(event) => {
                const video = videoRef.current;
                if (!video) return;
                video.volume = Number(event.target.value);
                video.muted = video.volume === 0;
              }}
            />
          </div>
          <span className="ml-2 font-mono text-[12.5px] text-[#F6F1E7]/90 tabular">
            {formatTimestamp(time)}
            <span className="mx-1 text-[#F6F1E7]/45">/</span>
            <span className="text-[#F6F1E7]/60">{formatTimestamp(duration)}</span>
          </span>
          <div className="relative ml-auto">
            <button
              type="button"
              className="player-btn !w-auto px-2.5 font-mono text-[12.5px] tabular"
              aria-label={`Playback speed ${rate}×`}
              aria-haspopup="menu"
              aria-expanded={speedMenu}
              onClick={() => setSpeedMenu((open) => !open)}
            >
              {rate}×
            </button>
            {speedMenu ? (
              <div role="menu" className="menu-pop absolute right-0 bottom-full mb-2 w-28 rounded-[12px] bg-[rgba(20,17,14,0.94)] p-1 shadow-xl ring-1 ring-white/10 backdrop-blur-md">
                {SPEEDS.map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    role="menuitemradio"
                    aria-checked={rate === speed}
                    className="flex h-9 w-full items-center justify-between rounded-[8px] px-3 font-mono text-[12.5px] hover:bg-white/10"
                    onClick={() => {
                      const video = videoRef.current;
                      if (video) video.playbackRate = speed;
                      setRate(speed);
                      setSpeedMenu(false);
                    }}
                  >
                    {speed}×{rate === speed ? <span aria-hidden="true">✓</span> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <IconButton label={fullscreen ? "Exit full screen (F)" : "Full screen (F)"} onClick={toggleFullscreen}>
            <FullscreenIcon exit={fullscreen} />
          </IconButton>
        </div>
      </div>
    </section>
  );
}

// ---------- Scrubber ----------

type Marker = { sec: number; notes: NoteResponse[] };

function Scrubber({
  time,
  duration,
  percent,
  bufferedPercent,
  markers,
  onSeek,
  onMarker,
}: {
  time: number;
  duration: number;
  percent: number;
  bufferedPercent: number;
  markers: Marker[];
  onSeek: (seconds: number) => void;
  onMarker: (marker: Marker) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const secondsAt = (clientX: number) => {
    const rect = railRef.current?.getBoundingClientRect();
    if (!rect || duration <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * duration;
  };

  const onPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const seconds = secondsAt(event.clientX);
    setHover(seconds);
    if (dragging) onSeek(seconds);
  };

  return (
    <div className="relative h-6">
      <div
        ref={railRef}
        role="slider"
        tabIndex={0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration || 0)}
        aria-valuenow={Math.round(time)}
        aria-valuetext={duration ? spokenRange(time, duration) : formatTimestamp(time)}
        className={`scrub absolute inset-x-0 top-0 h-6 cursor-pointer touch-none ${dragging ? "is-dragging" : ""}`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          onSeek(secondsAt(event.clientX));
        }}
        onPointerMove={onPointer}
        onPointerUp={(event) => {
          event.currentTarget.releasePointerCapture(event.pointerId);
          setDragging(false);
        }}
        onPointerLeave={() => {
          if (!dragging) setHover(null);
        }}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 10 : 5;
          if (event.key === "ArrowRight" || event.key === "ArrowUp") onSeek(time + step);
          else if (event.key === "ArrowLeft" || event.key === "ArrowDown") onSeek(time - step);
          else if (event.key === "Home") onSeek(0);
          else if (event.key === "End") onSeek(duration);
          else return;
          event.preventDefault();
        }}
      >
        <div className="scrub-rail">
          <div className="scrub-buffer" style={{ width: `${bufferedPercent}%` }} />
          {hover != null && duration > 0 ? <div className="scrub-hover" style={{ width: `${(hover / duration) * 100}%` }} /> : null}
          <div className="scrub-fill" style={{ width: `${percent}%` }} />
        </div>
        <div className="scrub-thumb" style={{ left: `${percent}%` }} />
        {hover != null && duration > 0 ? (
          <div className="scrub-tip" style={{ left: `clamp(24px, ${(hover / duration) * 100}%, calc(100% - 24px))` }}>
            {formatTimestamp(hover)}
          </div>
        ) : null}
      </div>
      {duration > 0
        ? markers.map((marker) => {
            const first = marker.notes[0];
            const snippet = first ? first.body.replace(/\s+/g, " ").slice(0, 60) + (first.body.length > 60 ? "…" : "") : "";
            const left = (marker.sec / duration) * 100;
            const align = left < 18 ? "is-start" : left > 82 ? "is-end" : "";
            return (
              <button
                key={marker.sec}
                type="button"
                className={`scrub-marker ${align}`}
                style={{ left: `${left}%` }}
                aria-label={`Note at ${formatTimestamp(marker.sec)}${marker.notes.length > 1 ? ` and ${marker.notes.length - 1} more` : ""}: ${snippet}`}
                onClick={() => onMarker(marker)}
              >
                <span className="scrub-marker-dot">{marker.notes.length > 1 ? <span className="scrub-marker-count">{marker.notes.length}</span> : null}</span>
                <span className="scrub-marker-tip" aria-hidden="true">
                  <span className="font-mono text-[11px] text-[#F6F1E7]/70 tabular">{formatTimestamp(marker.sec)}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug">{snippet}</span>
                  {marker.notes.length > 1 ? <span className="mt-1 block text-[11px] text-[#F6F1E7]/60">+{marker.notes.length - 1} more here</span> : null}
                </span>
              </button>
            );
          })
        : null}
    </div>
  );
}

function cluster(notes: NoteResponse[]) {
  const pinned = notes
    .filter((note) => note.timestampSec != null)
    .sort((a, b) => (a.timestampSec ?? 0) - (b.timestampSec ?? 0));
  const groups: Marker[] = [];
  for (const note of pinned) {
    const sec = note.timestampSec ?? 0;
    const last = groups.at(-1);
    if (last && Math.abs(sec - last.sec) <= 1) last.notes.push(note);
    else groups.push({ sec, notes: [note] });
  }
  return groups;
}

// ---------- Icons ----------

function IconButton({ label, onClick, children, className = "" }: { label: string; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" className={`player-btn ${className}`} aria-label={label} title={label} onClick={onClick}>
      {children}
    </button>
  );
}

function PlayIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {/* Shifted 1 unit left: a triangle's visual centre sits between its box centre and its centroid. */}
      <path d="M6 4.8v14.4a1 1 0 0 0 1.52.85l11.5-7.2a1 1 0 0 0 0-1.7L7.52 3.95A1 1 0 0 0 6 4.8Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5.5" y="4" width="4.5" height="16" rx="1.3" fill="currentColor" />
      <rect x="14" y="4" width="4.5" height="16" rx="1.3" fill="currentColor" />
    </svg>
  );
}

function ReplayIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4.5h4.5" />
    </svg>
  );
}

/** Drawn separately (not mirrored) so the "5" and the arrowheads both read correctly. */
function SkipIcon({ dir }: { dir: "back" | "fwd" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "back" ? (
        <>
          <path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.25" />
          <path d="M6.8 2.9v3.85h3.85" />
        </>
      ) : (
        <>
          <path d="M19.4 12a7.4 7.4 0 1 1-2.2-5.25" />
          <path d="M17.2 2.9v3.85h-3.85" />
        </>
      )}
      <text x="12" y="15.6" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, system-ui">
        5
      </text>
    </svg>
  );
}

function VolumeIcon({ level }: { level: number }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor" />
      {level === 0 ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
          {level > 0.5 ? <path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8" /> : null}
        </>
      )}
    </svg>
  );
}

function FullscreenIcon({ exit }: { exit: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {exit ? (
        <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
      ) : (
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      )}
    </svg>
  );
}
