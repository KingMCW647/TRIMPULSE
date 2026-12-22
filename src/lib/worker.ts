import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getClip, getDb, getJob, getProject, getUserById, nowIso, uid } from './db';
import { detectClips } from './detect';
import { extractAudio } from './ffmpeg';
import { getPlan, outputSize } from './plans';
import { renderClip } from './render';
import {
  makeTmpDir,
  posterFilePath,
  removeQuietly,
  renderFilePath,
  resolveStoredPath,
  sourceFilePath,
  storagePaths,
  toStoredPath,
  ensureStorage,
} from './storage';
import { transcribeAudio } from './transcribe';
import {
  COST_MODEL,
  creditsForDuration,
  recordUsage,
  refundProjectCredits,
} from './usage';
import {
  DEFAULT_CLIP_SETTINGS,
  type ClipRow,
  type ClipSettings,
  type JobRow,
  type ProjectRow,
  type Transcript,
  type CaptionPage,
} from './types';
import { getTrack } from './music';

declare global {
  // eslint-disable-next-line no-var
  var __reeloraWorker: { started: boolean; busy: boolean; timer: ReturnType<typeof setInterval> | null } | undefined;
}

function workerState() {
  if (!globalThis.__reeloraWorker) {
    globalThis.__reeloraWorker = { started: false, busy: false, timer: null };
  }
  return globalThis.__reeloraWorker;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function startWorker(): void {
  const state = workerState();
  if (state.started) return;
  state.started = true;
  try {
    ensureStorage();
    recoverInterruptedJobs();
  } catch (err) {
    console.error('[worker] startup recovery failed', err);
  }
  state.timer = setInterval(() => {
    void tick();
  }, 900);
}

/** Called after enqueue so a waiting worker picks the job up on the next tick. */
export function ensureWorker(): void {
  startWorker();
}

function refundForProject(projectId: string | null): void {
  if (!projectId) return;
  const project = getProject(projectId);
  if (!project || project.credits_used <= 0) return;
  try {
    const refunded = refundProjectCredits(project.user_id, project.id, project.credits_used);
    if (refunded) {
      getDb().prepare('UPDATE projects SET credits_used = 0, updated_at = ? WHERE id = ?').run(nowIso(), project.id);
    }
  } catch (err) {
    console.warn('[worker] could not refund credits for failed project', err);
  }
}

function recoverInterruptedJobs(): void {
  const db = getDb();
  const running = db.prepare("SELECT * FROM jobs WHERE status = 'running'").all() as JobRow[];
  const now = nowIso();
  for (const job of running) {
    if (job.attempts < 2) {
      db.prepare("UPDATE jobs SET status = 'queued', message = 'Resuming after a restart', progress = 0.02, started_at = NULL WHERE id = ?").run(job.id);
    } else {
      db.prepare("UPDATE jobs SET status = 'failed', error = ?, finished_at = ? WHERE id = ?").run('Job was interrupted twice.', now, job.id);
      if (job.type === 'analyze' && job.project_id) {
        db.prepare("UPDATE projects SET status = 'failed', error = ?, progress = 0, progress_message = '', updated_at = ? WHERE id = ?").run(
          'Processing was interrupted. Upload the video again.',
          now,
          job.project_id
        );
        refundForProject(job.project_id);
      }
      if (job.type === 'render' && job.clip_id) {
        db.prepare("UPDATE clips SET status = 'failed', error = ?, updated_at = ? WHERE id = ?").run(
          'Rendering was interrupted. Try exporting again.',
          now,
          job.clip_id
        );
      }
    }
  }
  // Entities left "in progress" with no live job are marked failed so the UI
  // never spins forever.
  const stuckProjects = db
    .prepare(
      "SELECT id FROM projects WHERE status = 'analyzing' AND id NOT IN (SELECT project_id FROM jobs WHERE project_id IS NOT NULL AND status IN ('queued','running'))"
    )
    .all() as { id: string }[];
  db.prepare(
    `UPDATE projects SET status = 'failed', error = 'Processing was interrupted. Upload the video again.', progress = 0, progress_message = '', updated_at = ?
     WHERE status = 'analyzing' AND id NOT IN (SELECT project_id FROM jobs WHERE project_id IS NOT NULL AND status IN ('queued','running'))`
  ).run(now);
  for (const row of stuckProjects) refundForProject(row.id);
  db.prepare(
    `UPDATE clips SET status = 'failed', error = 'Rendering was interrupted. Try exporting again.', updated_at = ?
     WHERE status = 'rendering' AND id NOT IN (SELECT clip_id FROM jobs WHERE clip_id IS NOT NULL AND status IN ('queued','running'))`
  ).run(now);
}

export function enqueueJob(input: { type: 'analyze' | 'render'; userId: string; projectId: string; clipId?: string | null }): JobRow {
  const db = getDb();
  const id = uid();
  db.prepare(
    `INSERT INTO jobs (id, user_id, project_id, clip_id, type, status, progress, message, created_at, attempts)
     VALUES (?, ?, ?, ?, ?, 'queued', 0, ?, ?, 0)`
  ).run(id, input.userId, input.projectId, input.clipId ?? null, input.type, input.type === 'analyze' ? 'Waiting in queue' : 'Waiting in queue', nowIso());
  ensureWorker();
  return getJob(id)!;
}

async function tick(): Promise<void> {
  const state = workerState();
  if (state.busy) return;
  const db = getDb();
  const job = db.prepare("SELECT * FROM jobs WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1").get() as JobRow | undefined;
  if (!job) return;
  state.busy = true;
  try {
    db.prepare("UPDATE jobs SET status = 'running', attempts = attempts + 1, started_at = ?, progress = 0.02, message = 'Starting' WHERE id = ?").run(nowIso(), job.id);
    try {
      if (job.type === 'analyze') await runAnalyze(job);
      else if (job.type === 'render') await runRender(job);
      else throw new Error(`Unknown job type: ${job.type}`);
      db.prepare("UPDATE jobs SET status = 'done', progress = 1, message = 'Complete', error = NULL, finished_at = ? WHERE id = ?").run(nowIso(), job.id);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const message = raw.replace(/\s+/g, ' ').slice(0, 500) || 'Job failed';
      console.error(`[worker] ${job.type} job ${job.id} failed:`, message);
      db.prepare("UPDATE jobs SET status = 'failed', error = ?, message = 'Failed', finished_at = ? WHERE id = ?").run(message, nowIso(), job.id);
      const now = nowIso();
      if (job.type === 'analyze' && job.project_id) {
        db.prepare("UPDATE projects SET status = 'failed', error = ?, progress = 0, progress_message = '', updated_at = ? WHERE id = ?").run(
          `We could not finish this video: ${message}`,
          now,
          job.project_id
        );
        refundForProject(job.project_id);
      }
      if (job.type === 'render' && job.clip_id) {
        db.prepare("UPDATE clips SET status = 'failed', error = ?, updated_at = ? WHERE id = ?").run(message, now, job.clip_id);
      }
    }
  } finally {
    state.busy = false;
  }
}

function updateJob(jobId: string, progress: number, message: string): void {
  getDb().prepare('UPDATE jobs SET progress = ?, message = ? WHERE id = ?').run(progress, message, jobId);
}

function updateProjectProgress(projectId: string, progress: number, message: string): void {
  getDb().prepare('UPDATE projects SET status = ?, progress = ?, progress_message = ?, updated_at = ? WHERE id = ?').run(
    'analyzing',
    progress,
    message,
    nowIso(),
    projectId
  );
}

async function runAnalyze(job: JobRow): Promise<void> {
  if (!job.project_id) throw new Error('Analyze job is missing a project');
  const project = getProject(job.project_id) as ProjectRow | undefined;
  if (!project) throw new Error('Project not found');
  const user = getUserById(job.user_id);
  if (!user) throw new Error('Account not found');
  const plan = getPlan(user.plan);
  const db = getDb();

  updateProjectProgress(project.id, 0.05, 'Reading the video');
  updateJob(job.id, 0.05, 'Reading the video');
  const sourcePath = resolveStoredPath(project.source_path);
  if (!sourcePath || !fs.existsSync(/* turbopackIgnore: true */ sourcePath)) throw new Error('The uploaded video file is missing');

  const tmpDir = makeTmpDir('analyze');
  try {
    let transcript: Transcript | null = null;
    if (project.has_audio) {
      updateProjectProgress(project.id, 0.12, 'Separating the audio track');
      updateJob(job.id, 0.12, 'Separating the audio track');
      const wavPath = path.join(tmpDir, 'audio.wav');
      await extractAudio(sourcePath, wavPath);

      updateProjectProgress(project.id, 0.28, 'Transcribing speech with local AI');
      updateJob(job.id, 0.28, 'Transcribing speech with local AI');
      transcript = await transcribeAudio(wavPath);
      removeQuietly(wavPath);
    }

    updateProjectProgress(
      project.id,
      0.72,
      transcript ? 'Finding the strongest moments' : 'Building a time-based draft (transcription unavailable)'
    );
    updateJob(job.id, 0.72, 'Finding the strongest moments');
    const result = await detectClips({
      transcript,
      durationSec: project.duration_sec,
      maxClips: plan.maxClips,
    });
    if (result.clips.length === 0) throw new Error('No clips could be created from this video');

    updateProjectProgress(project.id, 0.9, 'Writing captions and titles');
    updateJob(job.id, 0.9, 'Writing captions and titles');

    const now = nowIso();
    const insertClip = db.prepare(
      `INSERT INTO clips (id, project_id, user_id, title, hook, description, start_sec, end_sec, score, reasons_json, captions_json, settings_json, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`
    );
    const tx = db.transaction(() => {
      db.prepare('DELETE FROM clips WHERE project_id = ?').run(project.id);
      for (const clip of result.clips) {
        const settings: ClipSettings = {
          ...DEFAULT_CLIP_SETTINGS,
          trimStart: clip.startSec,
          trimEnd: clip.endSec,
        };
        insertClip.run(
          uid(),
          project.id,
          project.user_id,
          clip.title,
          clip.hook,
          clip.description,
          clip.startSec,
          clip.endSec,
          clip.score,
          JSON.stringify(clip.reasons),
          JSON.stringify(clip.captions),
          JSON.stringify(settings),
          now,
          now
        );
      }
      const source = result.engine === 'time-based' ? 'none' : result.engine === 'llm' ? 'llm' : 'whisper';
      db.prepare(
        `UPDATE projects SET status = 'ready', progress = 1, progress_message = '', error = NULL,
         transcript_json = ?, transcript_source = ?, language = ?, updated_at = ? WHERE id = ?`
      ).run(transcript ? JSON.stringify(transcript) : null, source, transcript?.language ?? null, now, project.id);
    });
    tx();

    recordUsage({
      userId: project.user_id,
      kind: 'analysis_minute',
      quantity: creditsForDuration(project.duration_sec),
      unitCostUsd: COST_MODEL.analysisPerMinuteUsd,
      meta: { projectId: project.id, engine: result.engine },
    });
  } finally {
    removeQuietly(tmpDir);
  }
}

async function runRender(job: JobRow): Promise<void> {
  if (!job.clip_id) throw new Error('Render job is missing a clip');
  const clip = getClip(job.clip_id) as ClipRow | undefined;
  if (!clip) throw new Error('Clip not found');
  const project = getProject(clip.project_id);
  if (!project) throw new Error('Project not found');
  const user = getUserById(job.user_id);
  if (!user) throw new Error('Account not found');
  const plan = getPlan(user.plan);
  const db = getDb();

  db.prepare("UPDATE clips SET status = 'rendering', error = NULL, updated_at = ? WHERE id = ?").run(nowIso(), clip.id);
  updateJob(job.id, 0.15, 'Preparing the timeline');

  const sourcePath = resolveStoredPath(project.source_path);
  if (!sourcePath || !fs.existsSync(/* turbopackIgnore: true */ sourcePath)) throw new Error('The source video file is missing');

  const settings = { ...DEFAULT_CLIP_SETTINGS, ...(JSON.parse(clip.settings_json || '{}') as Partial<ClipSettings>) } as ClipSettings;
  const clipStart = clamp(settings.trimStart, clip.start_sec, clip.end_sec);
  const clipEnd = clamp(settings.trimEnd, clip.start_sec, clip.end_sec);
  if (clipEnd - clipStart < 1) throw new Error('A clip must be at least one second long');
  if (clipEnd - clipStart > 90) throw new Error('A clip can be at most 90 seconds long');

  const captions = JSON.parse(clip.captions_json || '[]') as CaptionPage[];
  const { width, height } = outputSize(settings.aspect, plan.maxOutputSide);
  const track = getTrack(settings.music);
  const musicPath = track.file ? path.join(process.cwd(), 'public', track.file) : null;
  const usableMusic = musicPath && fs.existsSync(/* turbopackIgnore: true */ musicPath) ? musicPath : null;

  const outputAbs = renderFilePath(user.id, clip.id);
  const posterAbs = posterFilePath(clip.id);

  updateJob(job.id, 0.25, 'Rendering frames, captions and audio');
  const result = await renderClip({
    sourcePath,
    outputPath: outputAbs,
    posterPath: posterAbs,
    clipStart,
    clipEnd,
    captions,
    settings,
    width,
    height,
    aspect: settings.aspect,
    watermark: plan.watermark,
    hasAudio: Boolean(project.has_audio),
    musicPath: usableMusic,
  });

  updateJob(job.id, 0.95, 'Finalizing the MP4');
  const now = nowIso();
  db.prepare(
    `UPDATE clips SET status = 'rendered', output_path = ?, poster_path = ?, output_width = ?, output_height = ?,
     output_duration = ?, error = NULL, updated_at = ? WHERE id = ?`
  ).run(toStoredPath(outputAbs), toStoredPath(posterAbs), width, height, result.durationSec, now, clip.id);

  recordUsage({
    userId: user.id,
    kind: 'render_second',
    quantity: Math.round(result.durationSec * 100) / 100,
    unitCostUsd: COST_MODEL.renderPerSecondUsd,
    meta: { clipId: clip.id, projectId: project.id, width, height },
  });
}

export { sourceFilePath, storagePaths };
