import { MUSIC_TRACKS } from './music';
import { getPlan } from './plans';
import {
  DEFAULT_CLIP_SETTINGS,
  type Aspect,
  type CaptionPage,
  type CaptionStyleId,
  type ClipDTO,
  type ClipRow,
  type ClipSettings,
  type ProjectDTO,
  type ProjectRow,
} from './types';

const ASPECTS: Aspect[] = ['9:16', '1:1', '16:9'];
const CAPTION_STYLES: CaptionStyleId[] = ['punch', 'clean', 'karaoke'];
const MUSIC_IDS = new Set(MUSIC_TRACKS.map((t) => t.id));

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function parseSettings(row: Pick<ClipRow, 'settings_json' | 'start_sec' | 'end_sec'>): ClipSettings {
  let raw: Partial<ClipSettings> = {};
  try {
    raw = JSON.parse(row.settings_json || '{}') as Partial<ClipSettings>;
  } catch {
    raw = {};
  }
  return normalizeSettings(raw, null, row.start_sec, row.end_sec);
}

/**
 * Merge partial settings over a base (or the defaults) and clamp everything to
 * valid ranges. Timestamps stay inside the clip's original detected bounds.
 */
export function normalizeSettings(
  input: Partial<ClipSettings>,
  base: ClipSettings | null,
  startSec: number,
  endSec: number
): ClipSettings {
  const fallback: ClipSettings = base ?? { ...DEFAULT_CLIP_SETTINGS, trimStart: startSec, trimEnd: endSec };
  const aspect = ASPECTS.includes(input.aspect as Aspect) ? (input.aspect as Aspect) : fallback.aspect;
  const captionStyle = CAPTION_STYLES.includes(input.captionStyle as CaptionStyleId)
    ? (input.captionStyle as CaptionStyleId)
    : fallback.captionStyle;
  const music = typeof input.music === 'string' && MUSIC_IDS.has(input.music) ? input.music : fallback.music;
  const captionsOn = typeof input.captionsOn === 'boolean' ? input.captionsOn : fallback.captionsOn;
  const duckMusic = typeof input.duckMusic === 'boolean' ? input.duckMusic : fallback.duckMusic;
  const focusX = Number.isFinite(Number(input.focusX)) ? clamp(Number(input.focusX), 0, 1) : fallback.focusX;
  const musicVolume = Number.isFinite(Number(input.musicVolume)) ? clamp(Number(input.musicVolume), 0, 1) : fallback.musicVolume;
  const trimStartRaw = Number.isFinite(Number(input.trimStart)) ? Number(input.trimStart) : fallback.trimStart;
  const trimEndRaw = Number.isFinite(Number(input.trimEnd)) ? Number(input.trimEnd) : fallback.trimEnd;
  const trimStart = clamp(trimStartRaw, startSec, endSec);
  const trimEnd = clamp(trimEndRaw, startSec, endSec);
  const valid = trimEnd - trimStart >= 1;
  return {
    aspect,
    captionStyle,
    captionsOn,
    focusX: Math.round(focusX * 1000) / 1000,
    music,
    musicVolume: Math.round(musicVolume * 1000) / 1000,
    duckMusic,
    trimStart: valid ? Math.round(trimStart * 100) / 100 : fallback.trimStart,
    trimEnd: valid ? Math.round(trimEnd * 100) / 100 : fallback.trimEnd,
  };
}

export function parseCaptions(row: Pick<ClipRow, 'captions_json'>): CaptionPage[] {
  try {
    const parsed = JSON.parse(row.captions_json || '[]') as CaptionPage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Accepts caption edits from the studio. Text edits drop word timings for the
 * page (so it renders as one block); timings are clamped to the source clip.
 */
export function sanitizeCaptions(input: unknown, previous: CaptionPage[], clipStart: number, clipEnd: number): CaptionPage[] {
  if (!Array.isArray(input)) return previous;
  const previousById = new Map(previous.map((p) => [p.id, p]));
  const result: CaptionPage[] = [];
  for (const item of input.slice(0, 4000)) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : `p${result.length + 1}`;
    const prev = previousById.get(id);
    const start = clamp(Number.isFinite(Number(raw.start)) ? Number(raw.start) : prev?.start ?? clipStart, clipStart, clipEnd);
    const end = clamp(Number.isFinite(Number(raw.end)) ? Number(raw.end) : prev?.end ?? clipEnd, clipStart, clipEnd);
    if (end - start < 0.05) continue;
    const text = typeof raw.text === 'string' ? raw.text.replace(/\s+/g, ' ').trim().slice(0, 400) : prev?.text ?? '';
    if (!text) continue;
    const sameText = prev && prev.text === text;
    const words = sameText ? prev.words : null;
    result.push({ id, start: Math.round(start * 100) / 100, end: Math.round(end * 100) / 100, text, words });
  }
  return result;
}

export function toClipDTO(row: ClipRow): ClipDTO {
  const settings = parseSettings(row);
  let reasons: string[] = [];
  try {
    const parsed = JSON.parse(row.reasons_json || '[]');
    if (Array.isArray(parsed)) reasons = parsed.map(String);
  } catch {
    reasons = [];
  }
  const hasOutput = row.status === 'rendered' && Boolean(row.output_path) && Boolean(row.poster_path);
  const v = encodeURIComponent(row.updated_at);
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    hook: row.hook,
    description: row.description,
    startSec: row.start_sec,
    endSec: row.end_sec,
    score: row.score,
    reasons,
    captions: parseCaptions(row),
    settings,
    status: row.status,
    error: row.error,
    output: hasOutput
      ? {
          width: row.output_width ?? 0,
          height: row.output_height ?? 0,
          duration: row.output_duration ?? 0,
          url: `/api/media/render/${row.id}?v=${v}`,
          posterUrl: `/api/media/poster/${row.id}?v=${v}`,
        }
      : null,
    updatedAt: row.updated_at,
  };
}

export interface JobDTO {
  id: string;
  type: string;
  status: string;
  progress: number;
  message: string;
  error: string | null;
}

export function toJobDTO(row: {
  id: string;
  type: string;
  status: string;
  progress: number;
  message: string;
  error: string | null;
}): JobDTO {
  return { id: row.id, type: row.type, status: row.status, progress: row.progress, message: row.message, error: row.error };
}

export function toProjectDTO(row: ProjectRow, clipCount: number): ProjectDTO {
  return {
    id: row.id,
    title: row.title,
    originalName: row.original_name,
    durationSec: row.duration_sec,
    width: row.width,
    height: row.height,
    hasAudio: Boolean(row.has_audio),
    status: row.status,
    progress: row.progress,
    progressMessage: row.progress_message,
    error: row.error,
    transcriptSource: row.transcript_source,
    language: row.language,
    creditsUsed: row.credits_used,
    clipCount,
    createdAt: row.created_at,
  };
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function planSummary(planId: string) {
  const plan = getPlan(planId);
  return { id: plan.id, name: plan.name, price: plan.price, credits: plan.credits, maxClips: plan.maxClips, watermark: plan.watermark };
}
