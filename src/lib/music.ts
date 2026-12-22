export interface MusicTrack {
  id: string;
  name: string;
  mood: string;
  /** public URL for preview in the browser; null for no music */
  file: string | null;
  bpm: number | null;
}

/**
 * All beds are synthesized in-house by scripts/make_music.py and released
 * with the product (CC0). No third-party samples or licenses are involved.
 */
export const MUSIC_TRACKS: MusicTrack[] = [
  { id: 'none', name: 'No music', mood: 'Voice only', file: null, bpm: null },
  { id: 'warm-pulse', name: 'Warm Pulse', mood: 'Upbeat · lo-fi keys', file: '/music/warm-pulse.mp3', bpm: 96 },
  { id: 'night-drive', name: 'Night Drive', mood: 'Driving · synth bass', file: '/music/night-drive.mp3', bpm: 104 },
  { id: 'soft-focus', name: 'Soft Focus', mood: 'Calm · ambient pad', file: '/music/soft-focus.mp3', bpm: null },
];

export function getTrack(id: string): MusicTrack {
  return MUSIC_TRACKS.find((t) => t.id === id) ?? MUSIC_TRACKS[0];
}

export function musicFilePath(id: string): string | null {
  if (id === 'none') return null;
  const track = MUSIC_TRACKS.find((t) => t.id === id);
  return track && track.file ? track.file : null;
}
