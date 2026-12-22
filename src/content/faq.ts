export interface FaqItem {
  q: string;
  a: string;
}

/** Single source of truth for FAQ copy. Used on the landing page, /faq and JSON-LD. */
export const FAQS: FaqItem[] = [
  {
    q: 'What is TrimPulse?',
    a: 'TrimPulse is an all-in-one AI editor agent for creators. You upload one long video, and the agent transcribes it, finds the strongest moments, cuts short clips, adds word-timed captions, reframes them to 9:16, 1:1 or 16:9, adds background music that lowers when you speak, and exports the clip as MP4, plus an SRT subtitle file and a cover image. Podcasters, coaches, streamers and small agencies use it to turn one recording into a week of posts without editing software.',
  },
  {
    q: 'How does the AI editor agent work?',
    a: 'It works in three steps. First, TrimPulse turns the speech in your video into text with Whisper, an open-source speech model that runs on our server. Next, it looks for promising moments using rules you can check: a strong opening question or phrase, specific numbers, direct “you” language, a length of about 25 to 45 seconds, and a clean ending. Last, each chosen moment becomes an editable clip with captions, framing and music, ready to export.',
  },
  {
    q: 'What can the editor agent do?',
    a: 'It transcribes with word timings, finds and ranks promising clips, cuts on whole sentences, writes a title, hook and description for each clip, and builds three caption styles: Punch, Clean and Karaoke. It reframes every clip to 9:16, 1:1 or 16:9 with a focus slider, offers three original music tracks that lower automatically when you speak, and exports an MP4, an SRT subtitle file and a cover JPG.',
  },
  {
    q: 'How do credits work?',
    a: 'One credit is one minute of video you upload, rounded up per upload. A 12-minute video costs 12 credits. Editing, caption changes, caption styles, music tracks and MP4 exports are included. Unused credits reset on the 1st of each month (UTC) and do not roll over.',
  },
  {
    q: 'Do you charge for failed jobs?',
    a: 'No. Exports are included in your plan, so a failed export never costs credits. If processing fails after your credits were charged, the upload is refunded to your monthly balance automatically.',
  },
  {
    q: 'Will my clips go viral?',
    a: 'No tool can promise that, and we do not pretend to. Each clip gets a transparent score built from rules you can read: an opening question, specific numbers, direct “you” language, length and a clean ending. It helps you sort clips quickly. It is not a forecast of views, engagement or income.',
  },
  {
    q: 'Do I need my own AI account or API key?',
    a: 'No. TrimPulse runs speech-to-text on its own server, so you do not need to connect any AI service. You sign up, upload, and export.',
  },
  {
    q: 'What video formats and sizes are supported?',
    a: 'You can upload MP4, MOV or WebM files. The Free plan accepts files up to 300 MB and 15 minutes long. Paid plans go up to 3 GB and 8 hours on Studio; every plan shows its exact upload size and length limit on the pricing page.',
  },
  {
    q: 'What happens to my files?',
    a: 'Your uploads, clips and exports are private to your account. Delete a project at any time and its video is removed from storage. If you cancel a paid plan, your account returns to the Free limits at the end of the billing period and your existing files stay in your library.',
  },
  {
    q: 'Is my video used to train AI?',
    a: 'No. Your video is used only to make your clips. Speech is transcribed locally on the server with an open Whisper model. If the operator turns on the optional AI editor, only transcript text is sent to the language model — never your video or audio.',
  },
  {
    q: 'How much does TrimPulse cost?',
    a: 'There is a Free plan with 15 credits each month. Paid plans are Starter at $8, Advanced at $17, Creator at $35, Professional at $59 and Studio at $68 per month, billed monthly. You can also pay weekly (from $2 a week) or yearly (from $79 a year), which costs less per month. Every plan is self-serve, billed in USD through Stripe, and can be changed or cancelled any time from the billing portal. Clean 1080p exports start at $8.',
  },
  {
    q: 'Do I need editing skills to use it?',
    a: 'No. The agent does the first cut: it picks the moments, writes the captions and sets the framing. You can export a clip as it is, or fine-tune where it starts and ends, which part of the frame stays in view, the caption style and the music. If you leave every setting as it is, the suggested edit is ready to post.',
  },
];

/** Six questions shown on the landing page; the rest live on /faq. */
export const LANDING_FAQS: FaqItem[] = FAQS.slice(0, 6);
