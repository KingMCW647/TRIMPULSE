import { buildCaptionPages } from './captions';
import type { CaptionPage, Transcript, TranscriptSegment, Word } from './types';

export interface DetectedClip {
  title: string;
  hook: string;
  description: string;
  startSec: number;
  endSec: number;
  score: number;
  reasons: string[];
  captions: CaptionPage[];
}

export interface DetectResult {
  clips: DetectedClip[];
  engine: 'heuristic' | 'llm' | 'time-based';
}

interface Sentence {
  start: number;
  end: number;
  text: string;
  words: Word[];
  hook: number;
  question: boolean;
  interrogativeStart: boolean;
  powerHits: string[];
  hasNumbers: boolean;
  hasYou: boolean;
  wordCount: number;
}

const POWER_WORDS = new Set([
  'secret', 'secrets', 'mistake', 'mistakes', 'never', 'always', 'nobody', 'everyone', 'everybody',
  'stop', 'biggest', 'best', 'worst', 'truth', 'actually', 'imagine', 'warning', 'wrong',
  'changed', 'changes', 'simple', 'fastest', 'money', 'free', 'proof', 'shocking', 'unbelievable',
  'hate', 'love', 'dangerous', 'everything', 'nothing', 'hidden', 'fail', 'fails', 'failed',
  'broke', 'rich', 'viral',
]);

const INTERROGATIVE_START = new Set([
  'how', 'why', 'what', 'when', 'where', 'do', 'does', 'did', 'can', 'could', 'would',
  'should', 'is', 'are', 'was', 'were', 'have', 'has',
]);

const STOP_WORDS = new Set([
  'the', 'and', 'that', 'this', 'with', 'have', 'from', 'your', 'about', 'there', 'their', 'would',
  'could', 'should', 'which', 'when', 'what', 'where', 'will', 'just', 'like', 'then', 'than', 'them',
  'they', 'were', 'been', 'being', 'into', 'over', 'also', 'very', 'much', 'some', 'more', 'most',
  'only', 'even', 'because', 'really', 'actually', 'something', 'anything', 'everything', 'thing',
  'things', 'going', 'gonna', 'want', 'know', 'think', 'make', 'made', 'take', 'come', 'here', 'there',
  'these', 'those', 'does', 'did', 'doing', 'done', 'youre', "you're", 'your', 'yours', 'ours', 'lets',
  "let's", 'okay', 'well', 'right', 'yeah', 'like', 'said', 'says', 'say',
]);

const LEADING_FILLERS =
  /^(so|and|but|well|okay|ok|now|you know|honestly|look|listen|alright|right|basically|actually|i mean|see|um+|uh+)[,\s]+/i;

function cleanWord(w: string): string {
  return w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

function buildSentences(words: Word[]): Sentence[] {
  const sentences: Sentence[] = [];
  let current: Word[] = [];

  const push = () => {
    const cleaned = current.filter((w) => w.word.trim().length > 0);
    if (cleaned.length > 0) {
      const text = cleaned.map((w) => w.word).join(' ').replace(/\s+([,.!?;:])/g, '$1').trim();
      sentences.push(analyzeSentence(cleaned, text));
    }
    current = [];
  };

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const prev = current[current.length - 1];
    if (prev) {
      const gap = word.start - prev.end;
      if (gap > 1.15 && current.length >= 3) push();
    }
    current.push(word);
    const next = words[i + 1];
    const gapNext = next ? next.start - word.end : 1;
    const trimmed = word.word.trim();
    const endsSentence = /[.!?…]["')\]]?$/.test(trimmed);
    const endsSoft = /[,;:]$/.test(trimmed);
    if (endsSentence && (gapNext > 0.12 || current.length >= 5)) push();
    else if (gapNext > 0.75 && current.length >= 3) push();
    else if (endsSoft && current.length >= 12) push();
    else if (current.length >= 24) push();
  }
  push();

  // Glue lowercase continuations back onto the previous sentence so hooks do
  // not start mid-clause when the speaker paused.
  const merged: Sentence[] = [];
  for (const sentence of sentences) {
    const prev = merged[merged.length - 1];
    const firstWord = sentence.words[0]?.word.trim() ?? '';
    const startsLower = /^[a-z]/.test(firstWord);
    if (prev && startsLower && prev.wordCount + sentence.wordCount <= 30 && sentence.start - prev.end < 1.4) {
      const words = [...prev.words, ...sentence.words];
      const text = words.map((w) => w.word).join(' ').replace(/\s+([,.!?;:])/g, '$1').trim();
      merged[merged.length - 1] = analyzeSentence(words, text);
    } else {
      merged.push(sentence);
    }
  }
  return merged;
}

function analyzeSentence(words: Word[], text: string): Sentence {
  const tokens = words.map((w) => cleanWord(w.word).toLowerCase()).filter(Boolean);
  const first = tokens[0] ?? '';
  const question = /\?/.test(text);
  const wordCount = tokens.length;
  const interrogativeStart = INTERROGATIVE_START.has(first) && (question || wordCount <= 9);
  const lower = text.toLowerCase();
  const powerHits: string[] = [];
  for (const t of tokens) {
    if (POWER_WORDS.has(t) && !powerHits.includes(t)) powerHits.push(t);
  }
  const hasNumbers = /\d/.test(text) || /\b(one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million|billion)\b/i.test(text) || /[$%]/.test(text);
  const hasYou = /\byou(r|'re|'ll|'ve|r’|’re|’ll|’ve)?\b/i.test(text);
  const hasContrast = /\b(but|however|actually|instead|until|unless|because|yet)\b/i.test(lower);

  let hook = 0;
  if (question) hook += 2.4;
  if (interrogativeStart && !question) hook += 1.2;
  hook += Math.min(3.6, powerHits.length * 1.2);
  if (hasNumbers) hook += 1.2;
  if (hasYou) hook += 1.0;
  if (hasContrast) hook += 0.5;
  if (wordCount >= 4 && wordCount <= 20) hook += 0.4;

  return {
    start: words[0].start,
    end: words[words.length - 1].end + 0.12,
    text,
    words,
    hook,
    question,
    interrogativeStart,
    powerHits,
    hasNumbers,
    hasYou,
    wordCount,
  };
}

function makeTitle(hookSentence: string): string {
  let text = hookSentence.trim().replace(/\s+/g, ' ');
  for (let i = 0; i < 2; i++) {
    const stripped = text.replace(LEADING_FILLERS, '');
    if (stripped === text || stripped.length < 8) break;
    text = stripped;
  }
  const tokens = text.split(' ').filter(Boolean);
  const limited: string[] = [];
  for (const token of tokens) {
    if (limited.length >= 8) break;
    limited.push(token);
    if (/[.!?]$/.test(token)) break;
  }
  while (limited.length > 3 && /^(a|an|the|to|of|and|or|but|in|on|for|with|is|are|was|as|at|by)$/i.test(limited[limited.length - 1].replace(/[^\w']/g, ''))) {
    limited.pop();
  }
  let title = limited.join(' ').replace(/[,;:]+$/, '').replace(/[.]+$/, '');
  title = title.charAt(0).toUpperCase() + title.slice(1);
  if (title.length > 62) {
    title = title.slice(0, 59).replace(/\s+\S*$/, '') + '…';
  }
  return title || 'Untitled clip';
}

function makeDescription(clipText: string): string {
  const compact = clipText.replace(/\s+/g, ' ').trim();
  const sentences = compact.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
  const body = sentences.length > 220 ? sentences.slice(0, 217).replace(/\s+\S*$/, '') + '…' : sentences;
  const counts = new Map<string, number>();
  for (const raw of compact.toLowerCase().split(/\s+/)) {
    const word = cleanWord(raw);
    if (word.length < 5 || STOP_WORDS.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const tags = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || wordScore(b[0]) - wordScore(a[0]))
    .slice(0, 3)
    .map(([w]) => `#${w}`);
  return tags.length > 0 ? `${body}\n\n${tags.join(' ')}` : body;
}

function wordScore(w: string): number {
  return w.length >= 7 ? 1 : 0;
}

interface Candidate {
  i: number;
  j: number;
  start: number;
  end: number;
  duration: number;
  rawScore: number;
  hook: Sentence;
  sentences: Sentence[];
}

function buildReasonList(c: Candidate): string[] {
  const reasons: string[] = [];
  const first = c.hook;
  if (first.question) reasons.push('Opens with a question that makes viewers curious');
  else if (first.interrogativeStart) reasons.push('Opens with a question-style hook');
  if (first.powerHits.length > 0) {
    reasons.push(`Opens with a strong phrase: “${first.powerHits.slice(0, 2).join('”, “')}”`);
  }
  const clipText = c.sentences.map((s) => s.text).join(' ');
  if (/\d|[$%]/.test(clipText)) reasons.push('Uses specific numbers to hold attention');
  if (c.sentences.some((s) => s.hasYou)) reasons.push('Speaks directly to the viewer (“you”)');
  if (c.duration >= 25 && c.duration <= 45) {
    reasons.push(`${Math.round(c.duration)}s long — in the 25–45s range most Shorts use`);
  } else if (c.duration < 25) {
    reasons.push('Short and tight — easy to watch again');
  } else {
    reasons.push('Long enough to tell a complete story');
  }
  const last = c.sentences[c.sentences.length - 1];
  if (/[.!?…]["')\]]?\s*$/.test(last.text)) reasons.push('Ends on a complete thought');
  const wps = c.sentences.reduce((n, s) => n + s.wordCount, 0) / Math.max(1, c.duration);
  if (wps >= 2.0 && wps <= 3.8) reasons.push('Steady speaking pace');
  if (reasons.length === 0) reasons.push('Cut on sentence boundaries with a clean start and end');
  return reasons.slice(0, 5);
}

function timeBasedClips(durationSec: number, maxClips: number): DetectedClip[] {
  const total = Math.max(1, durationSec);
  const count = total < 25 ? 1 : Math.min(maxClips, Math.max(1, Math.floor(total / 40)));
  const segLen = Math.min(45, Math.max(8, total / count));
  const clips: DetectedClip[] = [];
  for (let i = 0; i < count; i++) {
    const start = Math.min(total - 1, i * segLen);
    const end = Math.min(total, start + segLen);
    if (end - start < 2) break;
    clips.push({
      title: `Draft clip ${i + 1}`,
      hook: '',
      description: '',
      startSec: Math.round(start * 100) / 100,
      endSec: Math.round(end * 100) / 100,
      score: 60,
      reasons: [
        'Automatic transcription was not available, so this is a time-based draft.',
        'Trim it by hand, or add captions in the studio.',
      ],
      captions: [],
    });
  }
  return clips;
}

function detectHeuristic(transcript: Transcript, maxClips: number): DetectedClip[] {
  const words = transcript.segments.flatMap((s) => s.words);
  if (words.length < 4) return [];
  const sentences = buildSentences(words);
  if (sentences.length === 0) return [];

  const totalDuration = Math.max(...sentences.map((s) => s.end));
  const isShortSource = totalDuration <= 62;
  const minDur = isShortSource ? 6 : 16;
  const maxDur = isShortSource ? totalDuration + 0.5 : 58;
  const target = isShortSource ? totalDuration : 32;

  const candidates: Candidate[] = [];
  for (let i = 0; i < sentences.length; i++) {
    let best: Candidate | null = null;
    for (let j = i; j < sentences.length; j++) {
      const start = sentences[i].start;
      const end = sentences[j].end;
      const duration = end - start;
      if (duration > maxDur && j > i) break;
      if (duration < minDur && j < sentences.length - 1) continue;

      const span = sentences.slice(i, j + 1);
      const restHook = span.slice(1).reduce((n, s) => n + s.hook, 0) / Math.max(1, span.length - 1);
      const lenFit = Math.max(0, 3 - Math.abs(duration - target) * (isShortSource ? 0.4 : 0.13));
      const lastText = span[span.length - 1].text.trim();
      const complete = /[.!?…]["')\]]?$/.test(lastText) ? 1.2 : 0.15;
      const totalWords = span.reduce((n, s) => n + s.wordCount, 0);
      const wps = totalWords / Math.max(1, duration);
      const pace = wps >= 2.0 && wps <= 3.8 ? 0.6 : 0;
      const clipText = span.map((s) => s.text).join(' ');
      const numberBonus = /\d|[$%]/.test(clipText) ? 0.4 : 0;
      const youBonus = span.filter((s) => s.hasYou).length >= 2 ? 0.3 : 0;
      const rawScore = sentences[i].hook * 1.3 + restHook * 0.9 + lenFit + complete + pace + numberBonus + youBonus;

      const candidate: Candidate = { i, j, start, end, duration, rawScore, hook: sentences[i], sentences: span };
      if (!best || candidate.rawScore > best.rawScore) best = candidate;
      // Stop extending once the clip is well past the target and has enough material.
      if (duration >= target + 12 && span.length >= 3) break;
    }
    if (best) candidates.push(best);
  }
  if (candidates.length === 0) return [];

  const sorted = [...candidates].sort((a, b) => b.rawScore - a.rawScore);
  const chosen: Candidate[] = [];

  const pick = (maxOverlap: number) => {
    for (const c of sorted) {
      if (chosen.length >= maxClips) return;
      if (chosen.includes(c)) continue;
      let overlaps = false;
      for (const other of chosen) {
        const overlap = Math.min(c.end, other.end) - Math.max(c.start, other.start);
        const shorter = Math.min(c.duration, other.duration);
        if (overlap > shorter * maxOverlap) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) chosen.push(c);
    }
  };
  pick(0.2);
  pick(0.4);

  const minWanted = Math.min(maxClips, Math.max(1, Math.floor(totalDuration / 60) + 1));
  if (chosen.length < minWanted) {
    // Fall back to evenly spaced parts of the video.
    const parts = Math.min(maxClips, minWanted);
    const segLen = totalDuration / parts;
    for (let p = 0; p < parts; p++) {
      const mid = p * segLen + segLen / 2;
      const near = sentences.reduce((best, s) =>
        Math.abs((s.start + s.end) / 2 - mid) < Math.abs((best.start + best.end) / 2 - mid) ? s : best
      );
      const idx = sentences.indexOf(near);
      let endIdx = idx;
      while (endIdx < sentences.length - 1 && sentences[endIdx + 1].end - sentences[idx].start <= Math.min(58, segLen + 6)) {
        endIdx++;
      }
      const span = sentences.slice(idx, endIdx + 1);
      const cand: Candidate = {
        i: idx,
        j: endIdx,
        start: span[0].start,
        end: span[span.length - 1].end,
        duration: span[span.length - 1].end - span[0].start,
        rawScore: 5,
        hook: span[0],
        sentences: span,
      };
      if (cand.duration >= 4 && !chosen.some((c) => Math.min(c.end, cand.end) - Math.max(c.start, cand.start) > 0.5 * Math.min(c.duration, cand.duration))) {
        chosen.push(cand);
      }
    }
  }

  const ordered = chosen.sort((a, b) => a.start - b.start);
  return ordered.map((c) => {
    const clipStart = Math.max(0, c.start);
    const clipEnd = c.end;
    const pages = buildCaptionPages(transcript, clipStart, clipEnd);
    const text = c.sentences.map((s) => s.text).join(' ');
    const score = Math.round(Math.min(96, Math.max(58, 55 + c.rawScore * 4.2)));
    return {
      title: makeTitle(c.hook.text),
      hook: c.hook.text.slice(0, 160),
      description: makeDescription(text),
      startSec: Math.round(clipStart * 100) / 100,
      endSec: Math.round(clipEnd * 100) / 100,
      score,
      reasons: buildReasonList(c),
      captions: pages,
    };
  });
}

// ---------------------------------------------------------------------------
// Optional LLM pass: only runs when OPENAI_API_KEY is set.
// ---------------------------------------------------------------------------

async function refineWithLlm(
  transcript: Transcript,
  heuristic: DetectedClip[],
  maxClips: number
): Promise<DetectedClip[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || process.env.USE_LLM_CLIPS === '0') return null;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const sentences = buildSentences(transcript.segments.flatMap((s) => s.words));
  if (sentences.length === 0) return null;
  const timeline = sentences.map((s, i) => `[${i}] ${s.start.toFixed(1)}-${s.end.toFixed(1)} ${s.text}`).join('\n');
  const prompt = `You pick short-form video clips from a transcript. Each line is [index] start-end text.\nReturn strict JSON: {"clips":[{"start":<index>,"end":<index>,"title":"<=60 chars","hook":"the opening line","description":"1-2 sentences plus 3 hashtags"}]}\nRules: up to ${maxClips} clips; each clip 15-55 seconds; start and end on whole sentences; do not overlap; pick moments with a strong hook, a clear payoff, and standalone meaning. Do not exaggerate or invent claims.\n\nTranscript:\n${timeline}`;
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a precise video editor. Reply with JSON only.' },
          { role: 'user', content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = JSON.parse(content) as { clips?: { start: number; end: number; title?: string; hook?: string; description?: string }[] };
    if (!Array.isArray(parsed.clips) || parsed.clips.length === 0) return null;

    const result: DetectedClip[] = [];
    for (const item of parsed.clips.slice(0, maxClips)) {
      const si = Math.round(Number(item.start));
      const ei = Math.round(Number(item.end));
      if (!Number.isFinite(si) || !Number.isFinite(ei) || si < 0 || ei >= sentences.length || ei < si) continue;
      const start = sentences[si].start;
      const end = sentences[ei].end;
      if (end - start < 5 || end - start > 62) continue;
      if (result.some((c) => Math.min(c.endSec, end) - Math.max(c.startSec, start) > 0.3 * Math.min(c.endSec - c.startSec, end - start))) continue;
      const match = heuristic.find((h) => Math.abs(h.startSec - start) < 1.2 && Math.abs(h.endSec - end) < 1.5);
      const text = sentences.slice(si, ei + 1).map((s) => s.text).join(' ');
      result.push({
        title: (item.title || '').trim().slice(0, 70) || makeTitle(sentences[si].text),
        hook: (item.hook || '').trim().slice(0, 200) || sentences[si].text.slice(0, 160),
        description: (item.description || '').trim().slice(0, 400) || makeDescription(text),
        startSec: Math.round(start * 100) / 100,
        endSec: Math.round(end * 100) / 100,
        score: match?.score ?? 80,
        reasons: [...(match?.reasons.slice(0, 3) ?? ['Aligned to whole sentences']), 'Picked and titled by the AI editor'],
        captions: buildCaptionPages(transcript, start, end),
      });
    }
    if (result.length === 0) return null;
    return result.sort((a, b) => a.startSec - b.startSec);
  } catch {
    return null;
  }
}

export async function detectClips(input: {
  transcript: Transcript | null;
  durationSec: number;
  maxClips: number;
}): Promise<DetectResult> {
  const { transcript, durationSec, maxClips } = input;
  if (!transcript || transcript.segments.length === 0) {
    return { clips: timeBasedClips(durationSec, maxClips), engine: 'time-based' };
  }
  const heuristic = detectHeuristic(transcript, maxClips);
  if (heuristic.length === 0) {
    return { clips: timeBasedClips(durationSec, maxClips), engine: 'time-based' };
  }
  const refined = await refineWithLlm(transcript, heuristic, maxClips);
  if (refined) return { clips: refined, engine: 'llm' };
  return { clips: heuristic, engine: 'heuristic' };
}

export type { TranscriptSegment };
