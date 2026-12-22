import type { Aspect, CaptionPage, CaptionStyleId, Transcript } from './types';

// ---------------------------------------------------------------------------
// Caption page building (word-timed, 2-4 words per page)
// ---------------------------------------------------------------------------

export function buildCaptionPages(
  transcript: Transcript,
  startSec: number,
  endSec: number,
  maxWords = 4
): CaptionPage[] {
  const words = transcript.segments.flatMap((s) => s.words).filter((w) => w.word.trim().length > 0);
  if (words.length === 0) return [];

  const inRange = words.filter((w) => w.end > startSec - 0.05 && w.start < endSec + 0.05);
  const pages: CaptionPage[] = [];
  let current: typeof inRange = [];

  const flush = () => {
    if (current.length === 0) return;
    const first = current[0];
    const last = current[current.length - 1];
    const idx = pages.length;
    pages.push({
      id: `p${idx + 1}`,
      start: Math.max(startSec, first.start),
      end: Math.min(endSec, last.end + 0.14),
      text: current.map((w) => w.word).join(' '),
      words: current.map((w) => ({ s: w.start, e: w.end, w: w.word })),
    });
    current = [];
  };

  for (let i = 0; i < inRange.length; i++) {
    const word = inRange[i];
    const prev = current[current.length - 1];
    if (prev) {
      const gap = word.start - prev.end;
      const pageSpan = word.end - current[0].start;
      if (gap > 0.65 || current.length >= maxWords || pageSpan > 2.9) flush();
    }
    current.push(word);
    const trimmed = word.word.trim();
    if (/[.!?…]["')\]]?$/.test(trimmed) || /[,;:]$/.test(trimmed)) {
      flush();
    }
  }
  flush();

  // Avoid overlapping pages: the previous page ends where the next starts.
  for (let i = 0; i < pages.length - 1; i++) {
    if (pages[i].end > pages[i + 1].start - 0.02) {
      pages[i].end = Math.max(pages[i].start + 0.2, pages[i + 1].start - 0.02);
    }
  }
  return pages;
}

export function visiblePages(pages: CaptionPage[], clipStart: number, clipEnd: number): CaptionPage[] {
  return pages.filter((p) => p.end > clipStart + 0.02 && p.start < clipEnd - 0.02);
}

// ---------------------------------------------------------------------------
// SRT export
// ---------------------------------------------------------------------------

function srtTime(sec: number): string {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const rest = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(rest).padStart(3, '0')}`;
}

export function formatSrt(pages: CaptionPage[], clipStart: number, clipEnd: number): string {
  const visible = visiblePages(pages, clipStart, clipEnd);
  return visible
    .map((page, i) => {
      const start = Math.max(0, page.start - clipStart);
      const end = Math.min(clipEnd - clipStart, page.end - clipStart);
      return `${i + 1}\n${srtTime(start)} --> ${srtTime(Math.max(start + 0.2, end))}\n${page.text.trim()}\n`;
    })
    .join('\n');
}

// ---------------------------------------------------------------------------
// ASS subtitle generation (burned-in captions + optional free-plan mark)
// ---------------------------------------------------------------------------

export interface AssOptions {
  pages: CaptionPage[];
  width: number;
  height: number;
  aspect: Aspect;
  style: CaptionStyleId;
  clipStart: number;
  clipEnd: number;
  captionsOn: boolean;
  watermark: boolean;
}

interface StyleDef {
  font: string;
  sizeFactor: number;
  base: string; // ASS &HAABBGGRR
  highlight: string | null;
  outlineColor: string;
  backColor: string;
  outline: number;
  shadow: number;
  borderStyle: 1 | 3;
  bold: 0 | -1;
  spacing: number;
  upper: boolean;
  wordHighlight: boolean;
}

// Colors are AABBGGRR: white &H00FFFFFF, yellow #FFD400 &H0000D4FF, brand mint #2EE6A4 &H00A4E62E
const STYLES: Record<CaptionStyleId, StyleDef> = {
  punch: {
    font: 'Anton',
    sizeFactor: 0.05,
    base: '&H00FFFFFF',
    highlight: '&H0000D4FF',
    outlineColor: '&H00000000',
    backColor: '&H99000000',
    outline: 0.0042,
    shadow: 0.0018,
    borderStyle: 1,
    bold: 0,
    spacing: 0.5,
    upper: true,
    wordHighlight: true,
  },
  clean: {
    font: 'Barlow Condensed',
    sizeFactor: 0.044,
    base: '&H00FFFFFF',
    highlight: null,
    outlineColor: '&H99000000',
    backColor: '&H00000000',
    outline: 0.006,
    shadow: 0,
    borderStyle: 3,
    bold: -1,
    spacing: 0,
    upper: false,
    wordHighlight: false,
  },
  karaoke: {
    font: 'Barlow Condensed',
    sizeFactor: 0.048,
    base: '&H00FFFFFF',
    highlight: '&H00A4E62E',
    outlineColor: '&H00000000',
    backColor: '&H80000000',
    outline: 0.004,
    shadow: 0.0012,
    borderStyle: 1,
    bold: -1,
    spacing: 0,
    upper: true,
    wordHighlight: true,
  },
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function assTime(sec: number): string {
  const cs = Math.max(0, Math.round(sec * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}

function escapeAssText(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

export const WATERMARK_TEXT = 'Made with TrimPulse';

export function buildAss(opts: AssOptions): string {
  const { pages, width, height, aspect, style, clipStart, clipEnd, captionsOn, watermark } = opts;
  const def = STYLES[style];
  const dur = Math.max(0.1, clipEnd - clipStart);

  const marginV = aspect === '9:16' ? Math.round(height * 0.235) : aspect === '1:1' ? Math.round(height * 0.18) : Math.round(height * 0.08);
  const marginH = aspect === '9:16' ? Math.round(width * 0.06) : Math.round(width * 0.065);
  const fontSize = Math.round(height * def.sizeFactor);
  const outline = Math.max(2, Math.round(height * def.outline));
  const shadow = Math.round(height * def.shadow);
  const spacing = def.spacing;

  const formatLine =
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding';

  const styleLine = (name: string, s: StyleDef): string =>
    `Style: ${name},${s.font},${fontSize},${s.base},${s.base},${s.outlineColor},${s.backColor},${s.bold},0,0,0,100,100,${spacing},0,${s.borderStyle},${outline},${shadow},2,${marginH},${marginH},${marginV},1`;

  const markSize = Math.round(Math.min(width, height) * 0.03);
  const markMargin = Math.round(height * 0.03);
  const markStyle = `Style: Mark,Inter Tight,${markSize},&H50FFFFFF,&H50FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,8,20,20,${markMargin},1`;

  const lines: string[] = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'WrapStyle: 0',
    'ScaledBorderAndShadow: yes',
    'YCbCr Matrix: TV.709',
    '',
    '[V4+ Styles]',
    formatLine,
    styleLine('Caption', def),
    markStyle,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  const pushEvent = (start: number, end: number, text: string, layer = 0) => {
    if (end - start < 0.03) return;
    lines.push(`Dialogue: ${layer},${assTime(start)},${assTime(end)},Caption,,0,0,0,,${text}`);
  };

  if (captionsOn) {
    const visible = visiblePages(pages, clipStart, clipEnd);
    for (const page of visible) {
      const base = def.base;
      if (def.wordHighlight && def.highlight && page.words && page.words.length > 0) {
        const words = page.words;
        for (let k = 0; k < words.length; k++) {
          const wordStartAbs = Math.max(words[k].s, page.start, clipStart);
          const nextBoundary = k + 1 < words.length ? Math.min(words[k + 1].s, page.end) : page.end;
          const wordEndAbs = Math.min(clipEnd, Math.max(nextBoundary, words[k].e));
          const s = clamp(wordStartAbs - clipStart, 0, dur);
          const e = clamp(wordEndAbs - clipStart, 0, dur);
          if (e - s < 0.03) continue;
          const parts = words.map((w, j) => {
            const token = escapeAssText(w.w);
            const transformed = def.upper ? token.toUpperCase() : token;
            const color = j === k ? `{\\c${def.highlight}&}` : `{\\c${base}&}`;
            return `${color}${transformed}`;
          });
          const fade = `{\\fad(50,20)}`;
          pushEvent(s, e, `${fade}${parts.join(' ')}`);
        }
      } else {
        const s = clamp(page.start - clipStart, 0, dur);
        const e = clamp(page.end - clipStart, 0, dur);
        const raw = escapeAssText(page.text);
        const text = def.upper ? raw.toUpperCase() : raw;
        pushEvent(s, e, `{\\fad(60,40)}${text}`);
      }
    }
  }

  if (watermark) {
    lines.push(
      `Dialogue: 2,${assTime(0)},${assTime(dur)},Mark,,0,0,0,,{\\fad(120,0)}${escapeAssText(WATERMARK_TEXT)}`
    );
  }

  return lines.join('\n') + '\n';
}
