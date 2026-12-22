export type Aspect = '9:16' | '1:1' | '16:9';
export type CaptionStyleId = 'punch' | 'clean' | 'karaoke';

export interface Word {
  start: number;
  end: number;
  word: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  words: Word[];
}

export interface Transcript {
  language: string;
  duration: number;
  segments: TranscriptSegment[];
}

export interface CaptionWord {
  /** absolute source time in seconds */
  s: number;
  /** absolute source time in seconds */
  e: number;
  w: string;
}

export interface CaptionPage {
  id: string;
  /** absolute source time in seconds */
  start: number;
  /** absolute source time in seconds */
  end: number;
  text: string;
  /** null when the user edited the text by hand */
  words: CaptionWord[] | null;
}

export interface ClipSettings {
  aspect: Aspect;
  captionStyle: CaptionStyleId;
  captionsOn: boolean;
  /** horizontal focus of the crop, 0 = left, 0.5 = center, 1 = right */
  focusX: number;
  music: string;
  musicVolume: number;
  duckMusic: boolean;
  trimStart: number;
  trimEnd: number;
}

export interface ProjectRow {
  id: string;
  user_id: string;
  title: string;
  original_name: string;
  source_path: string;
  size_bytes: number;
  mime: string;
  duration_sec: number;
  width: number;
  height: number;
  has_audio: number;
  status: 'uploaded' | 'analyzing' | 'ready' | 'failed';
  progress: number;
  progress_message: string;
  error: string | null;
  transcript_json: string | null;
  transcript_source: 'whisper' | 'llm' | 'none' | null;
  language: string | null;
  credits_used: number;
  created_at: string;
  updated_at: string;
}

export interface ClipRow {
  id: string;
  project_id: string;
  user_id: string;
  title: string;
  hook: string;
  description: string;
  start_sec: number;
  end_sec: number;
  score: number;
  reasons_json: string;
  captions_json: string;
  settings_json: string;
  status: 'draft' | 'rendering' | 'rendered' | 'failed';
  output_path: string | null;
  poster_path: string | null;
  output_width: number | null;
  output_height: number | null;
  output_duration: number | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClipDTO {
  id: string;
  projectId: string;
  title: string;
  hook: string;
  description: string;
  startSec: number;
  endSec: number;
  score: number;
  reasons: string[];
  captions: CaptionPage[];
  settings: ClipSettings;
  status: ClipRow['status'];
  error: string | null;
  output: {
    width: number;
    height: number;
    duration: number;
    url: string;
    posterUrl: string;
  } | null;
  updatedAt: string;
}

export interface ProjectDTO {
  id: string;
  title: string;
  originalName: string;
  durationSec: number;
  width: number;
  height: number;
  hasAudio: boolean;
  status: ProjectRow['status'];
  progress: number;
  progressMessage: string;
  error: string | null;
  transcriptSource: string | null;
  language: string | null;
  creditsUsed: number;
  clipCount: number;
  createdAt: string;
}

export interface JobRow {
  id: string;
  user_id: string;
  project_id: string | null;
  clip_id: string | null;
  type: 'analyze' | 'render';
  status: 'queued' | 'running' | 'done' | 'failed';
  progress: number;
  message: string;
  error: string | null;
  attempts: number;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  plan: string;
  role: string;
  created_at: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  plan: string;
  role: string;
  createdAt: string;
}

export const DEFAULT_CLIP_SETTINGS: Omit<ClipSettings, 'trimStart' | 'trimEnd'> = {
  aspect: '9:16',
  captionStyle: 'punch',
  captionsOn: true,
  focusX: 0.5,
  music: 'warm-pulse',
  musicVolume: 0.22,
  duckMusic: true,
};
