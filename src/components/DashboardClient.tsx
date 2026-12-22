'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatDuration } from '@/lib/serialize';
import type { ProjectDTO, PublicUser } from '@/lib/types';
import type { UsageSummary } from '@/lib/usage';

function fmtSize(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function StatusPill({ status }: { status: ProjectDTO['status'] }) {
  if (status === 'ready') return <span className="pill pill-good">Ready</span>;
  if (status === 'failed') return <span className="pill pill-bad">Failed</span>;
  return (
    <span className="pill pill-accent">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
      {status === 'uploaded' ? 'Queued' : 'Analyzing'}
    </span>
  );
}

export function DashboardClient({
  initialProjects,
  user,
  usage,
}: {
  initialProjects: ProjectDTO[];
  user: PublicUser;
  usage: UsageSummary;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectDTO[]>(initialProjects);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCount = projects.filter((p) => p.status === 'uploaded' || p.status === 'analyzing').length;

  // Poll while any project is being analyzed.
  useEffect(() => {
    if (activeCount === 0) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/projects', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { projects: ProjectDTO[] };
        setProjects(data.projects);
      } catch {
        // transient network errors are fine; next tick retries
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [activeCount]);

  // Refresh server-side credits when a project finishes.
  const prevActive = useRef(activeCount);
  useEffect(() => {
    if (prevActive.current > activeCount) router.refresh();
    prevActive.current = activeCount;
  }, [activeCount, router]);

  function pickFile(f: File | null) {
    setError(null);
    if (!f) return;
    const ok = /\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name);
    if (!ok) {
      setError({ message: 'Use an MP4, MOV, M4V, WebM or MKV file.' });
      return;
    }
    setFile(f);
    setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim());
  }

  const upload = useCallback(() => {
    if (!file || uploading) return;
    setError(null);
    setUploading(true);
    setProgress(0);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/projects');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onerror = () => {
      setUploading(false);
      setError({ message: 'The upload failed. Check your connection and try again.' });
    };
    xhr.onload = () => {
      let data: { project?: ProjectDTO; error?: string; code?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.project) {
        setProgress(100);
        router.push(`/studio/${data.project.id}`);
        router.refresh();
        return;
      }
      setUploading(false);
      setProgress(0);
      setError({ message: data.error || 'Upload failed. Try again.', code: data.code });
    };
    const fd = new FormData();
    fd.append('file', file);
    if (title.trim()) fd.append('title', title.trim());
    xhr.send(fd);
  }, [file, title, uploading, router]);

  async function removeProject(id: string) {
    setDeleting(id);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        setConfirmDelete(null);
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        setError({ message: data.error || 'Could not delete the project.' });
      }
    } catch {
      setError({ message: 'Could not reach the server. Try again.' });
    } finally {
      setDeleting(null);
    }
  }

  const planPct = Math.min(100, Math.round((usage.used / Math.max(1, usage.credits)) * 100));
  // resetsAt is the last millisecond of the month; show the day credits come back (UTC).
  const resets = new Date(new Date(usage.resetsAt).getTime() + 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

  return (
    <main className="mx-auto max-w-[1180px] px-4 pb-24 pt-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Studio</p>
          <h1 className="mt-2 text-[2rem] font-[640] leading-[1.05] tracking-[-0.04em] sm:text-[2.5rem]">
            Hey {user.name.split(' ')[0]}, ready to cut?
          </h1>
          <p className="mt-2 text-[15px] text-muted">Upload one long video. We will find the moments worth posting.</p>
        </div>
        <div className="card w-full p-4 sm:w-[300px]">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">{usage.remaining} credits left</span>
            <span className="text-muted">of {usage.credits}</span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={planPct} aria-valuemin={0} aria-valuemax={100} aria-label="Monthly credits used">
            <div className="h-full rounded-full transition-all" style={{ width: `${planPct}%`, background: planPct > 85 ? 'var(--bad)' : 'var(--accent)' }} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
            <span>Resets {resets}</span>
            <Link href="/settings" className="link font-semibold text-ink">
              Manage plan
            </Link>
          </div>
        </div>
      </div>

      {/* Upload */}
      <section className="card mt-7 overflow-hidden">
        <div className="p-5 sm:p-7">
          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                pickFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className={`flex flex-col items-center justify-center rounded-[20px] border-2 border-dashed px-5 py-10 text-center transition sm:py-12 ${
                dragOver ? 'border-accent bg-accent-soft' : 'border-line-strong bg-bg hover:border-accent/60'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-bg">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5M5 19h14" />
                </svg>
              </div>
              <h2 className="mt-4 text-xl font-semibold tracking-[-0.02em]">Drop your long video here</h2>
              <p className="mt-1.5 max-w-[420px] text-sm text-muted">
                MP4, MOV, M4V, WebM or MKV. We transcribe speech, find the strongest moments and build your clips.
              </p>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-dark mt-5">
                Choose a video
              </button>
              <p className="mt-4 text-xs text-muted">
                1 credit per minute, rounded up · You have {usage.remaining} credits left
              </p>
            </div>
          ) : (
            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-ink">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="3" />
                    <path d="m10 9.5 4.5 2.5-4.5 2.5v-5Z" fill="currentColor" stroke="none" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{file.name}</p>
                  <p className="text-sm text-muted">{fmtSize(file.size)} · {file.type || 'video'}</p>
                </div>
                {!uploading ? (
                  <button type="button" onClick={() => setFile(null)} className="btn btn-ghost btn-sm self-start sm:self-auto">
                    Choose another
                  </button>
                ) : null}
              </div>

              <div className="mt-5">
                <label htmlFor="upload-title" className="label">
                  Project title
                </label>
                <input
                  id="upload-title"
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  disabled={uploading}
                  placeholder="e.g. Podcast episode 42"
                />
              </div>

              {uploading ? (
                <div className="mt-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{progress >= 100 ? 'Uploaded. Starting analysis…' : 'Uploading…'}</span>
                    <span className="tabular-nums text-muted">{progress}%</span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-muted">Keep this tab open until the studio opens.</p>
                </div>
              ) : (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={upload} className="btn btn-primary">
                    Upload and find clips
                  </button>
                  <span className="text-xs text-muted">Credits are charged only after the file passes our checks.</span>
                </div>
              )}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.m4v,.webm,.mkv"
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />
        </div>

        {error ? (
          <div role="alert" className="flex flex-col gap-2 border-t border-[color:var(--bad)]/25 bg-bad-soft px-5 py-4 text-sm text-bad sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <span>{error.message}</span>
            {error.code === 'insufficient_credits' || error.code === 'storage_full' ? (
              <Link href="/settings" className="btn btn-dark btn-sm shrink-0">
                View plans
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Projects */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-[-0.02em]">Your projects</h2>
          <span className="text-sm text-muted">{projects.length} total</span>
        </div>

        {projects.length === 0 ? (
          <div className="mt-5 rounded-[20px] border border-dashed border-line-strong bg-bg-elev px-6 py-12 text-center">
            <p className="font-semibold">No projects yet</p>
            <p className="mx-auto mt-1.5 max-w-[380px] text-sm leading-relaxed text-muted">
              Upload a podcast, webinar, stream or talking-head video above. Clips usually finish in about the time it takes to
              transcribe the audio.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <div key={project.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-[17px] font-semibold tracking-[-0.015em]">{project.title}</h3>
                    <p className="mt-1 text-xs text-muted">
                      {formatDuration(project.durationSec)} · {project.width}×{project.height} · {fmtDate(project.createdAt)}
                    </p>
                  </div>
                  <StatusPill status={project.status} />
                </div>

                {project.status === 'ready' ? (
                  <div className="mt-5 flex flex-1 items-end justify-between gap-3">
                    <div>
                      <p className="text-2xl font-semibold leading-none tracking-[-0.03em]">{project.clipCount}</p>
                      <p className="mt-1 text-xs text-muted">clips ready to edit</p>
                    </div>
                    <Link href={`/studio/${project.id}`} className="btn btn-dark btn-sm">
                      Open studio
                    </Link>
                  </div>
                ) : project.status === 'failed' ? (
                  <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                    <p className="rounded-xl bg-bad-soft px-3 py-2 text-xs leading-relaxed text-bad">{project.error || 'Processing failed.'}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted">Credits for this upload were refunded.</span>
                      <button type="button" onClick={() => removeProject(project.id)} disabled={deleting === project.id} className="btn btn-ghost btn-sm">
                        {deleting === project.id ? 'Removing…' : 'Remove'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 flex-1">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>{project.progressMessage || 'Working on it'}</span>
                      <span className="tabular-nums">{Math.round(project.progress * 100)}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.max(4, Math.round(project.progress * 100))}%` }} />
                    </div>
                    <p className="mt-3 text-xs text-muted">You can leave this page. Analysis keeps running on the server.</p>
                  </div>
                )}

                {project.status === 'ready' ? (
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    <span className="text-xs text-muted">{project.creditsUsed} credits used</span>
                    {confirmDelete === project.id ? (
                      <span className="flex items-center gap-1.5">
                        <button type="button" onClick={() => removeProject(project.id)} disabled={deleting === project.id} className="btn btn-sm !h-8 bg-bad text-white">
                          {deleting === project.id ? 'Deleting…' : 'Delete'}
                        </button>
                        <button type="button" onClick={() => setConfirmDelete(null)} className="btn btn-ghost btn-sm !h-8">
                          Keep
                        </button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmDelete(project.id)} className="focus-ring rounded-full px-2 py-1 text-xs font-medium text-muted hover:text-bad">
                        Delete project
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
