import { getCurrentUser } from '@/lib/auth';
import { getClip } from '@/lib/db';
import { formatSrt } from '@/lib/captions';
import { jsonError, previewUnavailable } from '@/lib/http';
import { parseCaptions, parseSettings } from '@/lib/serialize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = previewUnavailable();
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError(401, 'Sign in to continue.');
  const { id } = await ctx.params;
  const clip = getClip(id);
  if (!clip || clip.user_id !== user.id) return jsonError(404, 'Clip not found.');
  const settings = parseSettings(clip);
  const captions = parseCaptions(clip);
  const srt = formatSrt(captions, settings.trimStart, settings.trimEnd);
  const slug = clip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'clip';
  return new Response(srt || '1\n00:00:00,000 --> 00:00:01,000\n(no captions)\n', {
    status: 200,
    headers: {
      'Content-Type': 'application/x-subrip; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug}.srt"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
