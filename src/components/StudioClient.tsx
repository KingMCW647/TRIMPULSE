'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { MUSIC_TRACKS, getTrack } from '@/lib/music';
import { formatDuration } from '@/lib/serialize';
import type { JobDTO } from '@/lib/serialize';
import type {
  Aspect,
  CaptionPage,
  CaptionStyleId,
  ClipDTO,
  ClipSettings,
  ProjectDTO,
  PublicUser,
} from '@/lib/types';
import type { UsageSummary } from '@/lib/usage';

interface Draft {
  title: string;
  hook: string;
  description: string;
  settings: ClipSettings;
  captions: CaptionPage[];
}

interface StudioProps {
  initialProject: ProjectDTO;
  initialClips: ClipDTO[];
  initialJob: JobDTO | null;
  user: PublicUser;
  watermark: boolean;
  usage: UsageSummary;
}

const STAGES: { at: number; label: string }[] = [
  { at: 0.05, label: 'Reading the video' },
  { at: 0.12, label: 'Separating the audio track' },
  { at: 0.28, label: 'Transcribing speech with local AI' },
  { at: 0.72, label: 'Finding the strongest moments' },
  { at: 0.9, label: 'Writing captions and titles' },
];

function toDraft(clip: ClipDTO): Draft {
  return {
    title: clip.title,
    hook: clip.hook,
    description: clip.description,
    settings: { ...clip.settings },
    captions: clip.captions.map((p) => ({ ...p, words: p.words ? p.words.map((w) => ({ ...w })) : null })),
  };
}

function clampNum(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec + 0.0001));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

const PlayIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
  </svg>
);
const PauseIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6.5" y="5" width="4" height="14" rx="1" />
    <rect x="13.5" y="5" width="4" height="14" rx="1" />
  </svg>
);
const UndoIcon = ({ flip = false }: { flip?: boolean }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h9a7 7 0 0 1 0 14h-3" />
  </svg>
);

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${checked ? 'border-accent bg-accent' : 'border-line-strong bg-surface-2'}`}
    >
      <span
        className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ${checked ? 'left-[25px]' : 'left-[3px]'}`}
      />
    </button>
  );
}

function CaptionOverlay({
  captions,
  settings,
  currentTime,
  watermark,
}: {
  captions: CaptionPage[];
  settings: ClipSettings;
  currentTime: number;
  watermark: boolean;
}) {
  const { trimStart, trimEnd, captionStyle, captionsOn, aspect } = settings;
  const page = captionsOn
    ? captions.find((p) => p.end > trimStart + 0.02 && p.start < trimEnd - 0.02 && currentTime >= p.start - 0.03 && currentTime < p.end + 0.04)
    : undefined;
  const bottom = aspect === '9:16' ? '23.5%' : aspect === '1:1' ? '18%' : '8%';

  let line: React.ReactNode = null;
  if (page) {
    if (captionStyle === 'clean' || !page.words || page.words.length === 0) {
      line = <span className={`cap-text ${captionStyle === 'clean' ? 'cap-clean' : captionStyle === 'punch' ? 'cap-punch' : 'cap-karaoke'}`}>{page.text}</span>;
    } else {
      const words = page.words;
      let active = -1;
      for (let i = 0; i < words.length; i++) {
        const next = i + 1 < words.length ? words[i + 1].s : page.end;
        if (currentTime >= words[i].s - 0.02 && currentTime < next + 0.02) {
          active = i;
          break;
        }
      }
      if (active === -1 && currentTime < words[0].s) active = 0;
      line = (
        <span className={`cap-text ${captionStyle === 'punch' ? 'cap-punch' : 'cap-karaoke'}`}>
          {words.map((w, i) => (
            <span key={i} className={i === active ? 'w-on' : undefined}>
              {w.w}
              {i < words.length - 1 ? ' ' : ''}
            </span>
          ))}
        </span>
      );
    }
  }

  return (
    <>
      {line ? (
        <div className="cap-layer" style={{ bottom }}>
          {line}
        </div>
      ) : null}
      {watermark ? <div className="cap-mark">Made with TrimPulse</div> : null}
    </>
  );
}

export function StudioClient({ initialProject, initialClips, initialJob, user, watermark, usage }: StudioProps) {
  const [project, setProject] = useState<ProjectDTO>(initialProject);
  const [clips, setClips] = useState<ClipDTO[]>(initialClips);
  const [job, setJob] = useState<JobDTO | null>(initialJob);
  const [selectedId, setSelectedId] = useState<string | null>(initialClips[0]?.id ?? null);
  const [draft, setDraft] = useState<Draft | null>(initialClips[0] ? toDraft(initialClips[0]) : null);
  const [tab, setTab] = useState<'post' | 'edit' | 'captions' | 'music'>('edit');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copyMsg, setCopyMsg] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialClips[0]?.settings.trimStart ?? 0);
  const [renderJob, setRenderJob] = useState<JobDTO | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [previewTrack, setPreviewTrack] = useState<string | null>(null);
  const [, setHistTick] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mixAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const draftRef = useRef<Draft | null>(draft);
  const clipsRef = useRef<ClipDTO[]>(initialClips);
  const selectedIdRef = useRef<string | null>(selectedId);
  const playingRef = useRef(false);
  const historyRef = useRef<Draft[]>([]);
  const futureRef = useRef<Draft[]>([]);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<{ clipId: string; payload: Draft } | null>(null);
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});

  draftRef.current = draft;
  clipsRef.current = clips;
  selectedIdRef.current = selectedId;

  const selectedClip = useMemo(() => clips.find((c) => c.id === selectedId) ?? null, [clips, selectedId]);
  const processing = project.status === 'uploaded' || project.status === 'analyzing';

  // ------------------------------------------------------------ saving ----
  const doSave = useCallback(async (clipId: string, payload: Draft): Promise<boolean> => {
    setSaveState('saving');
    setSaveError(null);
    try {
      const res = await fetch(`/api/clips/${clipId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { clip?: ClipDTO; error?: string };
      if (!res.ok || !data.clip) {
        setSaveState('error');
        setSaveError(data.error || 'Could not save your changes.');
        return false;
      }
      const saved = data.clip;
      setClips((prev) => prev.map((c) => (c.id === clipId ? saved : c)));
      if (selectedIdRef.current === clipId && !pendingSaveRef.current) setSaveState('saved');
      return true;
    } catch {
      setSaveState('error');
      setSaveError('Connection lost. Your latest change is not saved yet.');
      return false;
    }
  }, []);

  const scheduleSave = useCallback(
    (clipId: string, next: Draft) => {
      pendingSaveRef.current = { clipId, payload: next };
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setSaveState('saving');
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        const pending = pendingSaveRef.current;
        pendingSaveRef.current = null;
        if (pending) void doSave(pending.clipId, pending.payload);
      }, 650);
    },
    [doSave]
  );

  const flushSave = useCallback((): Promise<boolean> => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingSaveRef.current;
    pendingSaveRef.current = null;
    if (!pending) return Promise.resolve(true);
    return doSave(pending.clipId, pending.payload);
  }, [doSave]);

  const commit = useCallback(
    (updater: (d: Draft) => Draft, recordHistory = true) => {
      const prev = draftRef.current;
      const clipId = selectedIdRef.current;
      if (!prev || !clipId) return;
      const next = updater(prev);
      if (JSON.stringify(next) === JSON.stringify(prev)) return;
      draftRef.current = next;
      setDraft(next);
      if (recordHistory) {
        historyRef.current.push(prev);
        if (historyRef.current.length > 80) historyRef.current.shift();
        futureRef.current = [];
        setHistTick((t) => t + 1);
      }
      scheduleSave(clipId, next);
    },
    [scheduleSave]
  );

  const undo = useCallback(() => {
    const clipId = selectedIdRef.current;
    const prev = historyRef.current.pop();
    if (!prev || !clipId) return;
    const cur = draftRef.current;
    if (cur) futureRef.current.push(cur);
    draftRef.current = prev;
    setDraft(prev);
    setHistTick((t) => t + 1);
    scheduleSave(clipId, prev);
  }, [scheduleSave]);

  const redo = useCallback(() => {
    const clipId = selectedIdRef.current;
    const next = futureRef.current.pop();
    if (!next || !clipId) return;
    const cur = draftRef.current;
    if (cur) historyRef.current.push(cur);
    draftRef.current = next;
    setDraft(next);
    setHistTick((t) => t + 1);
    scheduleSave(clipId, next);
  }, [scheduleSave]);

  // --------------------------------------------------------- playback ----
  const startMixAudio = useCallback(() => {
    const d = draftRef.current;
    const v = videoRef.current;
    const a = mixAudioRef.current;
    if (!d || !v || !a) return;
    const track = getTrack(d.settings.music);
    if (!track.file) {
      a.pause();
      return;
    }
    const abs = new URL(track.file, window.location.href).href;
    if (a.src !== abs) a.src = track.file;
    const dur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 36;
    try {
      a.currentTime = Math.max(0, (v.currentTime - d.settings.trimStart) % dur);
    } catch {
      // ignore seek errors before metadata loads
    }
    a.volume = d.settings.duckMusic ? Math.min(1, d.settings.musicVolume * 0.6) : Math.min(1, d.settings.musicVolume);
    void a.play().catch(() => {});
  }, []);

  const stopPlayback = useCallback(() => {
    videoRef.current?.pause();
    mixAudioRef.current?.pause();
    playingRef.current = false;
    setPlaying(false);
  }, []);

  const finishPlayback = useCallback(() => {
    const v = videoRef.current;
    const d = draftRef.current;
    v?.pause();
    mixAudioRef.current?.pause();
    playingRef.current = false;
    setPlaying(false);
    if (v && d) {
      v.currentTime = d.settings.trimStart;
      setCurrentTime(d.settings.trimStart);
    }
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    const d = draftRef.current;
    if (!v || !d) return;
    if (playingRef.current) {
      stopPlayback();
      return;
    }
    previewAudioRef.current?.pause();
    setPreviewTrack(null);
    const { trimStart, trimEnd } = d.settings;
    if (v.currentTime < trimStart || v.currentTime >= trimEnd - 0.05) {
      v.currentTime = trimStart;
      setCurrentTime(trimStart);
    }
    v.play()
      .then(() => {
        playingRef.current = true;
        setPlaying(true);
        startMixAudio();
      })
      .catch(() => {
        playingRef.current = false;
        setPlaying(false);
      });
  }, [startMixAudio, stopPlayback]);

  const seekTo = useCallback((raw: number) => {
    const d = draftRef.current;
    const v = videoRef.current;
    if (!d || !v) return;
    const t = clampNum(raw, d.settings.trimStart, d.settings.trimEnd);
    v.currentTime = t;
    setCurrentTime(t);
    if (playingRef.current) {
      const a = mixAudioRef.current;
      const track = getTrack(d.settings.music);
      if (a && track.file) {
        const dur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 36;
        try {
          a.currentTime = Math.max(0, (t - d.settings.trimStart) % dur);
        } catch {
          // ignore
        }
      }
    }
  }, []);

  // Animation-frame loop that drives the caption highlight and stops at trimEnd.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const step = () => {
      const v = videoRef.current;
      const d = draftRef.current;
      if (v && d) {
        if (v.currentTime >= d.settings.trimEnd - 0.03) {
          finishPlayback();
          return;
        }
        setCurrentTime(v.currentTime);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, finishPlayback]);

  // ------------------------------------------------------ clip switching --
  const selectClip = useCallback(
    (id: string) => {
      if (id === selectedIdRef.current) return;
      void flushSave();
      stopPlayback();
      previewAudioRef.current?.pause();
      setPreviewTrack(null);
      const clip = clipsRef.current.find((c) => c.id === id);
      if (!clip) return;
      const next = toDraft(clip);
      selectedIdRef.current = id;
      draftRef.current = next;
      setSelectedId(id);
      setDraft(next);
      historyRef.current = [];
      futureRef.current = [];
      setHistTick((t) => t + 1);
      setCurrentTime(next.settings.trimStart);
      if (videoRef.current) videoRef.current.currentTime = next.settings.trimStart;
      setSaveState('idle');
      setSaveError(null);
      setExportError(null);
      setRenderJob(null);
    },
    [flushSave, stopPlayback]
  );

  // ------------------------------------------------ polling: analysis ----
  useEffect(() => {
    if (!processing) return;
    let stopped = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/projects/${project.id}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { project: ProjectDTO; clips: ClipDTO[]; job: JobDTO | null };
        if (stopped) return;
        setProject(data.project);
        setJob(data.job);
        if (data.project.status === 'ready') {
          setClips(data.clips);
          const first = data.clips[0];
          if (first) {
            const next = toDraft(first);
            selectedIdRef.current = first.id;
            draftRef.current = next;
            setSelectedId(first.id);
            setDraft(next);
            setCurrentTime(next.settings.trimStart);
          }
        }
      } catch {
        // next tick retries
      }
    };
    const timer = setInterval(poll, 1500);
    void poll();
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [processing, project.id]);

  // ------------------------------------------------ polling: rendering ---
  const renderingSelected = selectedClip?.status === 'rendering';
  useEffect(() => {
    if (!selectedId || !renderingSelected) return;
    let stopped = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/clips/${selectedId}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { clip: ClipDTO; job: JobDTO | null };
        if (stopped) return;
        setRenderJob(data.job);
        setClips((prev) => prev.map((c) => (c.id === data.clip.id ? data.clip : c)));
      } catch {
        // next tick retries
      }
    };
    const timer = setInterval(poll, 1000);
    void poll();
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [selectedId, renderingSelected]);

  // ------------------------------------------------------------ export ---
  const exportClip = useCallback(async () => {
    const clipId = selectedIdRef.current;
    if (!clipId) return;
    setExportError(null);
    const saved = await flushSave();
    if (!saved) {
      setExportError('Your latest edits are not saved yet. Fix the save error, then export again.');
      return;
    }
    try {
      const res = await fetch(`/api/clips/${clipId}/render`, { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { job?: JobDTO; error?: string };
      if (!res.ok || !data.job) {
        setExportError(data.error || 'Could not start the export.');
        return;
      }
      setRenderJob(data.job);
      setClips((prev) => prev.map((c) => (c.id === clipId ? { ...c, status: 'rendering', error: null } : c)));
    } catch {
      setExportError('Could not reach the server. Try again.');
    }
  }, [flushSave]);

  // --------------------------------------------------------- shortcuts ---
  keyHandlerRef.current = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName;
    const inputType = tag === 'INPUT' ? (target as HTMLInputElement).type : '';
    const isTyping =
      (tag === 'INPUT' && inputType !== 'range' && inputType !== 'button' && inputType !== 'checkbox') ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      Boolean(target?.isContentEditable);
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') {
      if (isTyping) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && e.key.toLowerCase() === 'y') {
      if (isTyping) return;
      e.preventDefault();
      redo();
      return;
    }
    if (isTyping || mod || e.altKey || !draftRef.current) return;
    if (e.key === ' ') {
      if (tag === 'BUTTON' || tag === 'A') return;
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowLeft') {
      if (tag === 'INPUT' || tag === 'A') return;
      e.preventDefault();
      seekTo((videoRef.current?.currentTime ?? 0) - (e.shiftKey ? 5 : 1));
    } else if (e.key === 'ArrowRight') {
      if (tag === 'INPUT' || tag === 'A') return;
      e.preventDefault();
      seekTo((videoRef.current?.currentTime ?? 0) + (e.shiftKey ? 5 : 1));
    }
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Save pending edits if the tab hides or the component unmounts.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flushSave();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [flushSave]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const pending = pendingSaveRef.current;
      pendingSaveRef.current = null;
      if (pending && typeof navigator !== 'undefined' && navigator.sendBeacon) {
        try {
          navigator.sendBeacon(
            `/api/clips/${pending.clipId}`,
            new Blob([JSON.stringify(pending.payload)], { type: 'application/json' })
          );
        } catch {
          // best effort
        }
      }
      videoRef.current?.pause();
      mixAudioRef.current?.pause();
      previewAudioRef.current?.pause();
    };
  }, []);

  // ------------------------------------------------------------ helpers --
  async function copyDescription() {
    const text = (draftRef.current?.description || '').trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopyMsg('Copied');
    } catch {
      setCopyMsg('Select the text to copy');
    }
    setTimeout(() => setCopyMsg(null), 1800);
  }

  function chooseMusic(id: string) {
    previewAudioRef.current?.pause();
    setPreviewTrack(null);
    commit((d) => ({ ...d, settings: { ...d.settings, music: id } }));
    if (playingRef.current) {
      const track = getTrack(id);
      if (!track.file) mixAudioRef.current?.pause();
      else startMixAudio();
    }
  }

  function togglePreview(id: string) {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (previewTrack === id) {
      audio.pause();
      setPreviewTrack(null);
      return;
    }
    const track = getTrack(id);
    if (!track.file) return;
    audio.src = track.file;
    audio.volume = 0.85;
    audio.currentTime = 0;
    void audio.play().then(() => setPreviewTrack(id)).catch(() => setPreviewTrack(null));
  }

  function onTrimStart(next: number) {
    const cur = draftRef.current;
    if (!cur) return;
    const value = Math.min(next, cur.settings.trimEnd - 1);
    commit((d) => ({ ...d, settings: { ...d.settings, trimStart: value } }));
    const v = videoRef.current;
    if (v && (v.currentTime < value || !playingRef.current)) {
      if (v.currentTime < value) {
        v.currentTime = value;
        setCurrentTime(value);
      }
    }
  }

  function onTrimEnd(next: number) {
    const cur = draftRef.current;
    if (!cur) return;
    const value = Math.max(next, cur.settings.trimStart + 1);
    commit((d) => ({ ...d, settings: { ...d.settings, trimEnd: value } }));
    const v = videoRef.current;
    if (v && v.currentTime > value) {
      v.currentTime = value;
      setCurrentTime(value);
      if (playingRef.current) finishPlayback();
    }
  }

  function updateCaptionText(pageId: string, text: string) {
    commit((d) => ({
      ...d,
      captions: d.captions.map((p) => (p.id === pageId ? { ...p, text, words: null } : p)),
    }));
  }

  // ------------------------------------------------------------ render ----
  const canUndo = historyRef.current.length > 0;
  const canRedo = futureRef.current.length > 0;
  const saveLabel = saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : saveState === 'error' ? 'Not saved' : '';

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-1.5 border-b border-line bg-bg/90 px-3 backdrop-blur-xl sm:gap-3 sm:px-4">
        <Logo href="/dashboard" size={26} />
        <span className="hidden h-5 w-px bg-line sm:block" />
        <Link href="/dashboard" className="focus-ring hidden rounded-full px-2 py-1.5 text-sm text-muted transition hover:text-ink sm:inline-flex">
          ← Projects
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold sm:text-[15px]">{project.title}</p>
        </div>

        {project.status === 'ready' && draft && selectedClip ? (
          <>
            <span
              aria-live="polite"
              className={`hidden min-w-[54px] text-right text-xs sm:inline ${saveState === 'error' ? 'text-bad' : 'text-muted'}`}
            >
              {saveLabel}
            </span>
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo (Ctrl or ⌘ + Z)"
              className="focus-ring hidden h-9 w-9 items-center justify-center rounded-full border border-line text-ink-2 transition hover:bg-surface-2 disabled:opacity-35 sm:inline-flex"
            >
              <UndoIcon />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo (Shift + Ctrl or ⌘ + Z)"
              className="focus-ring hidden h-9 w-9 items-center justify-center rounded-full border border-line text-ink-2 transition hover:bg-surface-2 disabled:opacity-35 sm:inline-flex"
            >
              <UndoIcon flip />
            </button>
            <ThemeToggle className="!hidden !h-9 !w-9 md:!inline-flex" />
            <button
              type="button"
              onClick={exportClip}
              disabled={selectedClip.status === 'rendering'}
              className="btn btn-primary btn-sm"
            >
              {selectedClip.status === 'rendering'
                ? 'Exporting…'
                : selectedClip.status === 'rendered'
                  ? 'Export again'
                  : 'Export MP4'}
            </button>
          </>
        ) : (
          <ThemeToggle className="!h-9 !w-9" />
        )}
      </header>

      {project.status !== 'ready' || !draft || !selectedClip ? (
        <main className="mx-auto flex min-h-[calc(100dvh-57px)] max-w-[720px] items-center justify-center px-4 py-10">
          {project.status === 'failed' ? (
            <div className="card w-full p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-bad-soft text-bad">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 8v5M12 16.5v.3" />
                  <circle cx="12" cy="12" r="9" />
                </svg>
              </div>
              <h1 className="mt-5 text-2xl font-semibold tracking-[-0.025em]">We could not finish this video</h1>
              <p className="mx-auto mt-2 max-w-[460px] text-sm leading-relaxed text-muted">
                {project.error || 'Processing failed.'}
              </p>
              <p className="mt-3 text-sm text-good">The credits for this upload were returned to your monthly balance.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/dashboard" className="btn btn-dark">
                  Back to projects
                </Link>
              </div>
            </div>
          ) : (
            <div className="card w-full p-8">
              <span className="eyebrow">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Working on it
              </span>
              <h1 className="mt-3 text-[1.9rem] font-[640] leading-[1.05] tracking-[-0.035em] sm:text-[2.3rem]">
                Finding your <span className="font-serif font-normal italic text-accent">best moments.</span>
              </h1>
              <p className="mt-2 text-sm text-muted">
                {project.title} · {formatDuration(project.durationSec)} long
              </p>

              <div className="mt-7">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{project.progressMessage || job?.message || 'Starting'}</span>
                  <span className="tabular-nums text-muted">{Math.round(Math.max(2, project.progress * 100))}%</span>
                </div>
                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(project.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-700"
                    style={{ width: `${Math.max(4, Math.round(project.progress * 100))}%` }}
                  />
                </div>
              </div>

              <ol className="mt-7 space-y-3">
                {STAGES.map((stage, i) => {
                  const nextAt = STAGES[i + 1]?.at ?? 1.01;
                  const done = project.progress >= nextAt;
                  const current = !done && project.progress >= stage.at - 0.02;
                  return (
                    <li key={stage.label} className="flex items-center gap-3 text-sm">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] ${
                          done
                            ? 'border-transparent bg-good-soft text-good'
                            : current
                              ? 'border-accent bg-accent-soft text-accent'
                              : 'border-line text-muted'
                        }`}
                      >
                        {done ? (
                          <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : current ? (
                          <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span className={done ? 'text-ink-2' : current ? 'font-semibold text-ink' : 'text-muted'}>{stage.label}</span>
                    </li>
                  );
                })}
              </ol>

              <p className="mt-7 rounded-2xl bg-bg px-4 py-3 text-xs leading-relaxed text-muted">
                Long videos take a few minutes to transcribe on the server. You can leave this page and come back — processing
                keeps running, and your clips will be waiting in Projects.
              </p>
            </div>
          )}
        </main>
      ) : (
        <main className="mx-auto max-w-[1500px] px-3 pb-10 pt-3 sm:px-4 lg:h-[calc(100dvh-57px)] lg:overflow-hidden">
          <div className="grid grid-cols-1 gap-4 lg:h-full lg:grid-cols-[246px_minmax(0,1fr)_352px]">
            {/* ------------------------------------------------ clip list */}
            <aside className="flex min-h-0 flex-col lg:overflow-y-auto lg:pr-1">
              <div className="mb-2 hidden items-baseline justify-between lg:flex">
                <h2 className="text-sm font-semibold">Clips</h2>
                <span className="text-xs text-muted">{clips.length} found</span>
              </div>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-2.5 lg:overflow-visible lg:pb-0">
                {clips.map((clip, i) => {
                  const selected = clip.id === selectedId;
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={() => selectClip(clip.id)}
                      aria-current={selected ? 'true' : undefined}
                      className={`focus-ring w-[216px] shrink-0 rounded-2xl border p-3 text-left transition lg:w-full ${
                        selected
                          ? 'border-accent bg-accent-soft shadow-[var(--shadow-sm)]'
                          : 'border-line bg-surface hover:border-line-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold tabular-nums text-muted">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="flex items-center gap-1.5">
                          {clip.status === 'rendered' ? <span className="h-1.5 w-1.5 rounded-full bg-good" title="Exported" /> : null}
                          {clip.status === 'rendering' ? (
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" title="Rendering" />
                          ) : null}
                          {clip.status === 'failed' ? <span className="h-1.5 w-1.5 rounded-full bg-bad" title="Export failed" /> : null}
                          <span className={`pill !h-[22px] !px-2 !text-[11px] ${clip.score >= 85 ? 'pill-good' : 'pill-neutral'}`}>
                            {Math.round(clip.score)}
                          </span>
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug tracking-[-0.01em]">{clip.title}</p>
                      <p className="mt-2 text-xs text-muted">
                        {formatDuration(clip.settings.trimEnd - clip.settings.trimStart)} · {clip.settings.aspect}
                        {clip.settings.captionsOn ? ' · captions' : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 hidden rounded-2xl border border-line bg-bg px-3 py-2.5 text-[11px] leading-relaxed text-muted lg:block">
                Scores are a transparent reading of the transcript, not a forecast of views. Read the reasons in the Post tab.
              </p>
            </aside>

            {/* ------------------------------------------------ preview */}
            <section className="flex min-h-0 min-w-0 flex-col gap-4 lg:overflow-y-auto lg:pr-1">
              <div className="flex items-center justify-center rounded-[22px] border border-line bg-[#0d0d0f] px-3 py-5 sm:px-6 sm:py-7">
                <div
                  className="relative"
                  style={
                    draft.settings.aspect === '9:16'
                      ? { height: 'clamp(300px, 56vh, 540px)', aspectRatio: '9 / 16' }
                      : draft.settings.aspect === '1:1'
                        ? { height: 'clamp(260px, 44vh, 430px)', aspectRatio: '1 / 1' }
                        : { width: '100%', maxWidth: 600, aspectRatio: '16 / 9' }
                  }
                >
                  <div className="cap-stage absolute inset-0 overflow-hidden rounded-[18px] bg-black shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
                    {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                    <video
                      ref={videoRef}
                      src={`/api/media/source/${project.id}`}
                      playsInline
                      preload="metadata"
                      className="absolute inset-0 h-full w-full cursor-pointer object-cover"
                      style={{ objectPosition: `${draft.settings.focusX * 100}% 42%` }}
                      onClick={togglePlay}
                      onLoadedMetadata={() => {
                        const d = draftRef.current;
                        const v = videoRef.current;
                        if (d && v) {
                          v.currentTime = d.settings.trimStart;
                          setCurrentTime(d.settings.trimStart);
                        }
                      }}
                    />
                    <CaptionOverlay
                      captions={draft.captions}
                      settings={draft.settings}
                      currentTime={currentTime}
                      watermark={watermark}
                    />
                    {!playing ? (
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label="Play preview"
                        className="focus-ring absolute left-1/2 top-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition hover:scale-105 hover:bg-black/70"
                      >
                        <PlayIcon size={22} />
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* transport */}
              <div className="rounded-2xl border border-line bg-surface px-4 py-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'Pause' : 'Play'}
                    className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-bg transition hover:opacity-85"
                  >
                    {playing ? <PauseIcon /> : <PlayIcon />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <input
                      type="range"
                      className="rng w-full"
                      aria-label="Timeline position"
                      min={draft.settings.trimStart}
                      max={draft.settings.trimEnd}
                      step={0.05}
                      value={clampNum(currentTime, draft.settings.trimStart, draft.settings.trimEnd)}
                      onChange={(e) => seekTo(Number(e.target.value))}
                      style={
                        {
                          '--fill': `${((clampNum(currentTime, draft.settings.trimStart, draft.settings.trimEnd) - draft.settings.trimStart) / Math.max(0.1, draft.settings.trimEnd - draft.settings.trimStart)) * 100}%`,
                        } as CSSProperties
                      }
                    />
                    <div className="flex items-center justify-between text-xs tabular-nums text-muted">
                      <span>
                        {fmtClock(currentTime - draft.settings.trimStart)} / {fmtClock(draft.settings.trimEnd - draft.settings.trimStart)}
                      </span>
                      <span className="hidden sm:inline">Space: play · ← →: jump 1s (Shift: 5s)</span>
                    </div>
                  </div>
                  <span className="pill pill-neutral hidden sm:inline-flex">{draft.settings.aspect}</span>
                </div>
              </div>

              {saveState === 'error' && saveError ? (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:var(--bad)]/30 bg-bad-soft px-4 py-3 text-sm text-bad">
                  <span>{saveError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const d = draftRef.current;
                      const id = selectedIdRef.current;
                      if (d && id) void doSave(id, d);
                    }}
                    className="btn btn-sm !h-8 bg-bad text-white"
                  >
                    Retry save
                  </button>
                </div>
              ) : null}

              {exportError ? (
                <div role="alert" className="rounded-2xl border border-[color:var(--bad)]/30 bg-bad-soft px-4 py-3 text-sm text-bad">
                  {exportError}
                </div>
              ) : null}

              {selectedClip.status === 'rendering' ? (
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-accent" /> Rendering your clip
                    </span>
                    <span className="text-xs tabular-nums text-muted">{Math.round((renderJob?.progress ?? 0.15) * 100)}%</span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${Math.max(6, Math.round((renderJob?.progress ?? 0.15) * 100))}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {renderJob?.message || 'Preparing frames, captions and audio'} — usually 10–40 seconds. You can switch clips while this finishes.
                  </p>
                </div>
              ) : null}

              {selectedClip.status === 'failed' ? (
                <div className="rounded-2xl border border-[color:var(--bad)]/30 bg-bad-soft p-4 text-sm text-bad">
                  <p className="font-semibold">Export failed</p>
                  <p className="mt-1 break-words">{selectedClip.error || 'Something went wrong while rendering.'}</p>
                  <button type="button" onClick={exportClip} className="btn btn-dark btn-sm mt-3">
                    Try export again
                  </button>
                </div>
              ) : null}

              {selectedClip.status === 'rendered' && selectedClip.output ? (
                <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-good-soft text-good">
                          <svg width="11" height="11" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M4.5 10.5 8.2 14l7.3-8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                        Export ready
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {selectedClip.output.width}×{selectedClip.output.height} · H.264 MP4 · {formatDuration(selectedClip.output.duration)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a href={`${selectedClip.output.url}&dl=1`} className="btn btn-primary btn-sm">
                        Download MP4
                      </a>
                      <a href={`${selectedClip.output.posterUrl}&dl=1`} className="btn btn-ghost btn-sm">
                        Cover JPG
                      </a>
                      <a href={`/api/clips/${selectedClip.id}/srt`} className="btn btn-ghost btn-sm">
                        SRT
                      </a>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-4 sm:flex-row">
                    {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                    <video
                      key={selectedClip.output.url}
                      src={selectedClip.output.url}
                      poster={selectedClip.output.posterUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-[250px] w-auto max-w-full self-start rounded-xl border border-line bg-black object-contain sm:max-w-[44%]"
                    />
                    <div className="min-w-0 flex-1">
                      <label className="label" htmlFor="out-desc">
                        Caption to paste when you post
                      </label>
                      <textarea
                        id="out-desc"
                        readOnly
                        value={draft.description}
                        rows={5}
                        className="input !bg-bg !text-[13px]"
                        onFocus={(e) => e.currentTarget.select()}
                      />
                      <button type="button" onClick={copyDescription} className="btn btn-ghost btn-sm mt-2">
                        {copyMsg || 'Copy caption'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </section>

            {/* ------------------------------------------------ inspector */}
            <aside className="flex min-h-0 flex-col lg:overflow-y-auto lg:pl-1">
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-surface-2 p-1" role="tablist" aria-label="Clip settings">
                {(
                  [
                    ['edit', 'Edit'],
                    ['captions', 'Captions'],
                    ['music', 'Music'],
                    ['post', 'Post'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={`focus-ring rounded-lg px-1 py-2 text-[13px] font-semibold transition ${
                      tab === id ? 'bg-surface text-ink shadow-[var(--shadow-sm)]' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-3 rounded-[20px] border border-line bg-surface p-4 sm:p-5">
                {tab === 'edit' ? (
                  <div className="space-y-6">
                    <div>
                      <span className="label">Aspect ratio</span>
                      <div className="grid grid-cols-3 gap-2">
                        {(['9:16', '1:1', '16:9'] as Aspect[]).map((a) => {
                          const active = draft.settings.aspect === a;
                          return (
                            <button
                              key={a}
                              type="button"
                              onClick={() => commit((d) => ({ ...d, settings: { ...d.settings, aspect: a } }))}
                              aria-pressed={active}
                              className={`flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-xs font-semibold transition ${
                                active ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-bg text-muted hover:text-ink'
                              }`}
                            >
                              <span className="flex h-7 items-center">
                                <span
                                  className={`block rounded-[3px] border-2 ${active ? 'border-accent bg-accent/30' : 'border-line-strong'}`}
                                  style={{ width: a === '9:16' ? 14 : a === '1:1' ? 22 : 30, height: a === '16:9' ? 17 : 24 }}
                                />
                              </span>
                              {a}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-2 text-xs text-muted">
                        {draft.settings.aspect === '9:16'
                          ? 'For Shorts, Reels and TikTok.'
                          : draft.settings.aspect === '1:1'
                            ? 'For square feed posts.'
                            : 'For YouTube and embedded players.'}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label className="label !mb-0" htmlFor="focus-range">
                          Framing
                        </label>
                        <span className="text-xs tabular-nums text-muted">{Math.round(draft.settings.focusX * 100)}%</span>
                      </div>
                      <input
                        id="focus-range"
                        type="range"
                        className="rng mt-1"
                        min={0}
                        max={1}
                        step={0.01}
                        value={draft.settings.focusX}
                        onChange={(e) => commit((d) => ({ ...d, settings: { ...d.settings, focusX: Number(e.target.value) } }))}
                        style={{ '--fill': `${draft.settings.focusX * 100}%` } as CSSProperties}
                      />
                      <div className="flex gap-2">
                        {(
                          [
                            ['Left', 0.2],
                            ['Center', 0.5],
                            ['Right', 0.8],
                          ] as const
                        ).map(([label, value]) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => commit((d) => ({ ...d, settings: { ...d.settings, focusX: value } }))}
                            className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                              Math.abs(draft.settings.focusX - value) < 0.04
                                ? 'border-accent bg-accent-soft text-ink'
                                : 'border-line text-muted hover:text-ink'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-muted">
                        Slides the crop left or right. If a face sits off-center in the preview, nudge it here.
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span className="label !mb-0">Trim</span>
                        <span className="text-xs tabular-nums text-muted">
                          {fmtClock(draft.settings.trimEnd - draft.settings.trimStart)} long
                        </span>
                      </div>
                      <div className="mt-3 space-y-3">
                        <div>
                          <div className="flex items-center justify-between text-xs text-muted">
                            <label htmlFor="trim-start">Start</label>
                            <span className="tabular-nums">+{fmtClock(draft.settings.trimStart - selectedClip.startSec)}</span>
                          </div>
                          <input
                            id="trim-start"
                            type="range"
                            className="rng"
                            min={selectedClip.startSec}
                            max={Math.max(selectedClip.startSec + 0.5, draft.settings.trimEnd - 1)}
                            step={0.05}
                            value={draft.settings.trimStart}
                            onChange={(e) => onTrimStart(Number(e.target.value))}
                            style={
                              {
                                '--fill': `${((draft.settings.trimStart - selectedClip.startSec) / Math.max(0.1, draft.settings.trimEnd - 1 - selectedClip.startSec)) * 100}%`,
                              } as CSSProperties
                            }
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-xs text-muted">
                            <label htmlFor="trim-end">End</label>
                            <span className="tabular-nums">+{fmtClock(draft.settings.trimEnd - selectedClip.startSec)}</span>
                          </div>
                          <input
                            id="trim-end"
                            type="range"
                            className="rng"
                            min={Math.min(selectedClip.endSec - 0.5, draft.settings.trimStart + 1)}
                            max={selectedClip.endSec}
                            step={0.05}
                            value={draft.settings.trimEnd}
                            onChange={(e) => onTrimEnd(Number(e.target.value))}
                            style={
                              {
                                '--fill': `${((draft.settings.trimEnd - (draft.settings.trimStart + 1)) / Math.max(0.1, selectedClip.endSec - (draft.settings.trimStart + 1))) * 100}%`,
                              } as CSSProperties
                            }
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          commit((d) => ({
                            ...d,
                            settings: { ...d.settings, trimStart: selectedClip.startSec, trimEnd: selectedClip.endSec },
                          }));
                          seekTo(selectedClip.startSec);
                        }}
                        className="mt-3 text-xs font-semibold text-muted underline underline-offset-2 transition hover:text-ink"
                      >
                        Reset to the full detected clip
                      </button>
                      <p className="mt-3 rounded-xl bg-bg px-3 py-2 text-xs leading-relaxed text-muted">
                        Exports must be 1 to 90 seconds. Audio fades out over the last 1.5 seconds.
                      </p>
                    </div>
                  </div>
                ) : null}

                {tab === 'captions' ? (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-bg px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold">Burn captions into the video</p>
                        <p className="text-xs text-muted">Word-timed from the transcript.</p>
                      </div>
                      <Toggle
                        checked={draft.settings.captionsOn}
                        onChange={(v) => commit((d) => ({ ...d, settings: { ...d.settings, captionsOn: v } }))}
                        label="Burn captions into the video"
                      />
                    </div>

                    <div>
                      <span className="label">Style</span>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            ['punch', 'Punch', 'Yellow word pop'],
                            ['clean', 'Clean', 'Boxed, calm'],
                            ['karaoke', 'Karaoke', 'Accent highlight'],
                          ] as [CaptionStyleId, string, string][]
                        ).map(([id, name, sub]) => {
                          const active = draft.settings.captionStyle === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => commit((d) => ({ ...d, settings: { ...d.settings, captionStyle: id } }))}
                              aria-pressed={active}
                              className={`rounded-xl border p-2 text-left transition ${
                                active ? 'border-accent bg-accent-soft' : 'border-line bg-bg hover:border-line-strong'
                              }`}
                            >
                              <div className="flex h-16 items-center justify-center overflow-hidden rounded-lg bg-[#101014] px-1">
                                {id === 'punch' ? (
                                  <span style={{ fontFamily: 'var(--font-anton)', textTransform: 'uppercase', color: '#fff', fontSize: 15, lineHeight: 1.05, textAlign: 'center' }}>
                                    MAKE IT <span style={{ color: '#ffd400' }}>LAND</span>
                                  </span>
                                ) : null}
                                {id === 'clean' ? (
                                  <span style={{ fontFamily: 'var(--font-barlow)', fontWeight: 700, color: '#fff', background: 'rgba(0,0,0,.65)', fontSize: 13, padding: '3px 6px', borderRadius: 4, textAlign: 'center', lineHeight: 1.1 }}>
                                    Make it land.
                                  </span>
                                ) : null}
                                {id === 'karaoke' ? (
                                  <span style={{ fontFamily: 'var(--font-barlow)', fontWeight: 800, textTransform: 'uppercase', color: '#fff', fontSize: 15, lineHeight: 1.05, textAlign: 'center' }}>
                                    MAKE IT <span style={{ color: '#2ee6a4' }}>LAND</span>
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-2 text-xs font-semibold">{name}</p>
                              <p className="text-[11px] text-muted">{sub}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      {(() => {
                        const visible = draft.captions.filter(
                          (p) => p.end > draft.settings.trimStart + 0.02 && p.start < draft.settings.trimEnd - 0.02
                        );
                        return (
                          <>
                            <div className="flex items-center justify-between">
                              <span className="label !mb-0">Caption lines</span>
                              <span className="text-xs text-muted">{visible.length} in this clip</span>
                            </div>
                            {visible.length === 0 ? (
                              <p className="mt-3 rounded-xl border border-dashed border-line-strong bg-bg p-4 text-xs leading-relaxed text-muted">
                                No timed captions were found for this video. Transcription may have been unavailable, or this
                                clip has no speech. Export still works without captions.
                              </p>
                            ) : (
                              <div className="mt-3 max-h-[340px] space-y-2 overflow-y-auto pr-1">
                                {visible.map((page) => (
                                  <div key={page.id} className="rounded-xl border border-line bg-bg p-2.5">
                                    <div className="mb-1 flex items-center justify-between text-[11px] tabular-nums text-muted">
                                      <span>{fmtClock(Math.max(0, page.start - selectedClip.startSec))}</span>
                                      {page.words ? null : (
                                        <span className="pill pill-neutral !h-[18px] !px-1.5 !text-[10px]">edited</span>
                                      )}
                                    </div>
                                    <input
                                      aria-label={`Caption line at ${fmtClock(Math.max(0, page.start - selectedClip.startSec))}`}
                                      className="w-full rounded-lg border border-transparent bg-transparent px-1 py-1 text-sm font-medium text-ink outline-none transition focus:border-accent focus:bg-surface"
                                      value={page.text}
                                      maxLength={240}
                                      onChange={(e) => updateCaptionText(page.id, e.target.value)}
                                      onBlur={() => void flushSave()}
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                            <p className="mt-2 text-xs leading-relaxed text-muted">
                              Rewrite any line. Word highlight turns off for lines you change.
                            </p>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                ) : null}

                {tab === 'music' ? (
                  <div className="space-y-5">
                    <div>
                      <span className="label">Music track</span>
                      <div className="space-y-2">
                        {MUSIC_TRACKS.map((track) => {
                          const active = draft.settings.music === track.id;
                          return (
                            <div
                              key={track.id}
                              className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition ${
                                active ? 'border-accent bg-accent-soft' : 'border-line bg-bg'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => chooseMusic(track.id)}
                                aria-pressed={active}
                                className="focus-ring min-w-0 flex-1 rounded-lg px-1.5 py-1 text-left"
                              >
                                <p className="text-sm font-semibold">{track.name}</p>
                                <p className="text-xs text-muted">{track.mood}</p>
                              </button>
                              {track.file ? (
                                <button
                                  type="button"
                                  onClick={() => togglePreview(track.id)}
                                  aria-label={previewTrack === track.id ? `Stop preview of ${track.name}` : `Preview ${track.name}`}
                                  className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:bg-surface-2"
                                >
                                  {previewTrack === track.id ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                                </button>
                              ) : null}
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                                  active ? 'border-accent' : 'border-line-strong'
                                }`}
                                aria-hidden="true"
                              >
                                {active ? <span className="h-1.5 w-1.5 rounded-full bg-accent" /> : null}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {draft.settings.music !== 'none' ? (
                      <>
                        <div>
                          <div className="flex items-center justify-between">
                            <label className="label !mb-0" htmlFor="music-vol">
                              Music volume
                            </label>
                            <span className="text-xs tabular-nums text-muted">{Math.round(draft.settings.musicVolume * 100)}%</span>
                          </div>
                          <input
                            id="music-vol"
                            type="range"
                            className="rng mt-1"
                            min={0.05}
                            max={0.6}
                            step={0.01}
                            value={draft.settings.musicVolume}
                            onChange={(e) => commit((d) => ({ ...d, settings: { ...d.settings, musicVolume: Number(e.target.value) } }))}
                            style={{ '--fill': `${((draft.settings.musicVolume - 0.05) / 0.55) * 100}%` } as CSSProperties}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-bg px-4 py-3">
                          <div>
                            <p className="text-sm font-semibold">Lower music under speech</p>
                            <p className="text-xs text-muted">Turns the music down while you talk.</p>
                          </div>
                          <Toggle
                            checked={draft.settings.duckMusic}
                            onChange={(v) => commit((d) => ({ ...d, settings: { ...d.settings, duckMusic: v } }))}
                            label="Lower music under speech"
                          />
                        </div>
                      </>
                    ) : null}

                    <p className="rounded-xl bg-bg px-3 py-2.5 text-xs leading-relaxed text-muted">
                      All three tracks are made in-house by TrimPulse and free to use commercially. No stock license or
                      attribution needed. The browser preview plays the music at a lowered level; the export lowers it under
                      your voice automatically.
                    </p>
                  </div>
                ) : null}

                {tab === 'post' ? (
                  <div className="space-y-4">
                    <div>
                      <label className="label" htmlFor="clip-title">
                        Title
                      </label>
                      <input
                        id="clip-title"
                        className="input"
                        value={draft.title}
                        maxLength={120}
                        onChange={(e) => commit((d) => ({ ...d, title: e.target.value }))}
                        onBlur={() => void flushSave()}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="clip-hook">
                        Hook
                      </label>
                      <textarea
                        id="clip-hook"
                        rows={2}
                        className="input"
                        value={draft.hook}
                        maxLength={300}
                        onChange={(e) => commit((d) => ({ ...d, hook: e.target.value }))}
                        onBlur={() => void flushSave()}
                      />
                      <p className="mt-1 text-xs text-muted">The opening line you want viewers to hear.</p>
                    </div>
                    <div>
                      <label className="label" htmlFor="clip-desc">
                        Description and hashtags
                      </label>
                      <textarea
                        id="clip-desc"
                        rows={6}
                        className="input"
                        value={draft.description}
                        maxLength={1200}
                        onChange={(e) => commit((d) => ({ ...d, description: e.target.value }))}
                        onBlur={() => void flushSave()}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={copyDescription} className="btn btn-ghost btn-sm">
                        {copyMsg || 'Copy description'}
                      </button>
                      <a href={`/api/clips/${selectedClip.id}/srt`} className="btn btn-ghost btn-sm">
                        Download SRT
                      </a>
                    </div>

                    <div className="rounded-2xl border border-line bg-bg p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">Why this clip scored {Math.round(selectedClip.score)}</p>
                        <span className="pill pill-neutral">Heuristic</span>
                      </div>
                      <ul className="mt-3 space-y-2 text-[13px] leading-snug text-ink-2">
                        {selectedClip.reasons.map((reason) => (
                          <li key={reason} className="flex gap-2">
                            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-muted">
                        The score is a transparent reading of the transcript: hook words, numbers, pace, length and how the
                        thought ends. It is not a forecast of views.
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed text-muted">
                      Source range {fmtClock(selectedClip.startSec)}–{fmtClock(selectedClip.endSec)} of the original video. The
                      original file is never changed.
                    </p>
                  </div>
                ) : null}
              </div>

              <p className="mt-3 px-1 text-center text-[11px] text-muted">
                {user.name.split(' ')[0]} · {usage.remaining} credits left this month
              </p>
            </aside>
          </div>
        </main>
      )}

      <audio ref={mixAudioRef} preload="none" />
      <audio ref={previewAudioRef} preload="none" onEnded={() => setPreviewTrack(null)} />
    </div>
  );
}
