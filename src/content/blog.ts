export interface BlogSection {
  /** Question-style or descriptive subheading (rendered as h2). */
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  quote?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  /** ISO date, e.g. '2026-12-22' */
  date: string;
  updated?: string;
  author: string;
  authorRole: string;
  readingMinutes: number;
  category: string;
  keywords: string[];
  /** Answer-first opening paragraph. Search engines and AI answers quote this. */
  lead: string;
  takeaways: string[];
  sections: BlogSection[];
}

const AUTHOR = 'TrimPulse Team';
const ROLE = 'TrimPulse editorial';

/**
 * Blog posts, newest first. Written for creators deciding whether an AI editor
 * agent fits their workflow. Keep every claim true to the product.
 */
export const POSTS: BlogPost[] = [
  {
    slug: 'what-is-an-ai-editor-agent',
    title: 'What is an AI editor agent? And what it should do for creators',
    description:
      'An AI editor agent takes a raw video and returns a finished edit without editing software. Here are the five jobs it should do, what it should never promise, and how TrimPulse handles each step.',
    date: '2026-12-22',
    author: AUTHOR,
    authorRole: ROLE,
    readingMinutes: 4,
    category: 'Fundamentals',
    keywords: ['AI editor agent', 'what is an AI editor agent', 'AI video editor', 'all-in-one video editing for creators'],
    lead: 'An AI editor agent is software that takes a raw video and returns a finished edit without you touching an editing program. For short-form creators, a good editor agent does the whole chain in one pass: it transcribes the video, picks the moments worth posting, cuts them cleanly, captions and reframes them, and exports files you can upload right away.',
    takeaways: [
      'An AI editor agent runs the whole edit, not one step like cutting, captioning or reframing alone.',
      'It should explain its picks in plain words instead of promising views or income.',
      'The result should stay editable: trim, focus point, caption style and music under your control.',
      'Pricing should be predictable before you upload.',
    ],
    sections: [
      {
        heading: 'What does an AI editor agent actually do?',
        paragraphs: [
          'A chat assistant answers questions in text. An editor agent acts on your footage. You hand it a long recording, and it works through the steps an editor would: listen, choose, cut, caption, frame and deliver.',
          'TrimPulse is built as one of these agents. It takes an upload, runs the edit as a single pipeline, and returns a set of short clips as editable drafts. You can export any clip untouched, or adjust the trim, framing, caption style and music before you do.',
        ],
      },
      {
        heading: 'The five jobs a creator needs from an editor agent',
        paragraphs: ['A tool that only does one of these leaves you stitching tabs together. The agent should cover all five:'],
        bullets: [
          'Transcription. Speech becomes text with word-level timings, so captions and clip boundaries follow what was actually said.',
          'Selection. Promising moments are scored and ranked, and each pick comes with reasons written in plain English.',
          'Assembly. Each clip is cut on whole sentences and gets a title, a hook and a description.',
          'Polish. Word-timed captions, reframing to 9:16, 1:1 or 16:9, a focus slider for what stays in frame, and music that lowers under your voice.',
          'Delivery. An MP4, an SRT subtitle file and a cover image, so the clip is ready to post.',
        ],
      },
      {
        heading: 'Where single-purpose tools stop short',
        paragraphs: [
          'Most AI video tools do one job. A clipper suggests timestamps. A caption tool adds subtitles. A reframing tool changes the crop. Each one is useful on its own, but you still move files between tabs and pay several subscriptions.',
          'The promise behind an all-in-one editor agent is fewer handoffs. One upload should be enough to get a captioned, reframed clip with music and a cover image, plus the freedom to change any part of it.',
        ],
      },
      {
        heading: 'What an editor agent should not promise',
        paragraphs: [
          'No tool can tell you how many views a clip will get. Audience, topic, timing and distribution decide that. TrimPulse scores clips from the transcript with simple rules you can read: an opening question or strong phrase, specific numbers, direct “you” language, length in the 25–45 second range and a clean ending. The score helps you sort clips quickly.',
          'Transcription can also make mistakes, especially with names and jargon. Review every clip before you post it.',
        ],
        quote: 'A clip score is a reading of the transcript, not a forecast of views.',
      },
      {
        heading: 'How TrimPulse handles each step',
        paragraphs: [
          'Speech is transcribed on the server with an open Whisper model, so there is no API key to connect. If the operator turns on the optional AI editor, only transcript text is sent to the language model — never your video or audio.',
          'Captions are fixed into the video on export in one of three styles: Punch, Clean or Karaoke. Free renders at 720p with a small watermark; every paid plan exports clean 1080p. Your files are private to your account, and deleting a project removes its video, clips and exports from storage.',
        ],
      },
      {
        heading: 'Who is an editor agent for?',
        bullets: [
          'Podcasters and interview hosts who publish long episodes and want clips from each one.',
          'Coaches, consultants and educators who record webinars or talking-head lessons.',
          'Streamers who want highlight clips from long sessions.',
          'Small agencies that need a repeatable clip workflow for several clients.',
        ],
        paragraphs: [
          'It is not a replacement for a full editing program. If you need multi-camera editing, motion graphics or detailed sound design, keep your editing suite. The agent is for spoken video that needs to become short, captioned, platform-ready clips.',
          'An AI editor agent is worth using when it returns a finished, editable clip from one upload and charges in a way you can predict. TrimPulse uses one credit for one minute of uploaded video, rounded up per upload, with edits and exports included. The Free plan includes 15 credits each month, and paid plans start at $8 a month ($2 a week or $79 a year).',
        ],
      },
    ],
  },
  {
    slug: 'long-podcast-to-shorts-without-a-timeline',
    title: 'How to turn a long podcast into Shorts without editing software',
    description:
      'A step-by-step workflow for turning one podcast episode into a week of Shorts: record as usual, upload once, review the agent’s picks, export three to six vertical clips with captions, and schedule them.',
    date: '2026-12-19',
    author: AUTHOR,
    authorRole: ROLE,
    readingMinutes: 3,
    category: 'Workflow',
    keywords: ['podcast to Shorts', 'podcast clips', 'turn podcast into short videos', 'AI podcast clipping'],
    lead: 'To turn a long podcast into Shorts without editing software, record as usual, upload the episode once, and let an AI editor agent cut the first set of clips. Then review the picks and export the best three to six with captions and vertical framing. The heavy part — scrubbing, cutting and captioning — happens in one pass instead of an afternoon.',
    takeaways: [
      'Upload the episode once and let the agent build the first set of clips.',
      'Post three to six strong clips per episode instead of every pick.',
      'Aim for 25–45 seconds with a hook in the first sentence and a complete ending.',
      'Captions and vertical framing do the work for viewers watching with sound off.',
    ],
    sections: [
      {
        heading: 'Why podcasts make good short clips, and what to check before you upload',
        paragraphs: [
          'A podcast episode is already built from complete thoughts. Guests tell stories, answer questions and make points in sentences that stand on their own. Any episode usually holds several moments that make sense without the rest of the conversation.',
          'The work is finding those moments, then making them work in a vertical feed with the sound off. That is exactly the job an editor agent can take over. A short checklist before you upload keeps the review fast:',
        ],
        bullets: [
          'Export your recording as MP4, MOV or WebM.',
          'Check that your file fits your plan limits: Free accepts 300 MB and 15 minutes; paid plans go up to 3 GB and 8 hours on Studio.',
          'Write down the two or three topics you care about most, so your review is fast.',
          'Avoid commercial music in the source if the platform might claim it.',
        ],
      },
      {
        heading: 'What the agent does with your episode',
        paragraphs: [
          'TrimPulse transcribes the episode on its own server with Whisper, an open-source speech model, so there is no API key to connect. It then scores promising moments, cuts each one on whole sentences, and writes a title, hook and description for every clip.',
          'Captions are built word by word and the clip is prepared for vertical framing. You get a set of editable drafts in the studio. Nothing is posted for you: you decide what leaves the studio.',
        ],
      },
      {
        heading: 'How to pick the clips worth posting',
        bullets: [
          'Open with a hook. A question or a bold claim in the first sentence gives a scrolling viewer a reason to stop.',
          'Stay near 25–45 seconds. That is the range most short posts use; trim further if a clip drags.',
          'End on a complete thought. A clean ending is easier to follow and easier to remember.',
          'Read the reasons. Each TrimPulse pick lists why it was chosen, so you can agree with the score or overrule it.',
          'Pick three to six per episode. A few strong clips beat a flood of average ones.',
        ],
      },
      {
        heading: 'Make the clip work with the sound off',
        paragraphs: [
          'Feeds autoplay muted, so captions carry the hook. Choose a style that fits the clip: Punch for energy, Clean for authority, Karaoke for explainers where the word-by-word highlight helps people follow along.',
          'Keep the framing on the speaker with the focus slider, and keep any background music low. TrimPulse lowers the music under your voice automatically, so every word stays clear.',
        ],
      },
      {
        heading: 'A repeatable weekly workflow',
        bullets: [
          'Record the episode as usual, then export the file.',
          'Upload it to TrimPulse. A 60-minute episode uses 60 credits.',
          'Read the ranked clips and their reasons. Open the three to six most promising.',
          'Fine-tune trim, focus, caption style and music. Rewrite titles and hooks if you have a better angle.',
          'Export each clip with its MP4, SRT file and cover image.',
          'Schedule the clips across the week instead of posting everything on one day.',
        ],
      },
      {
        heading: 'What it costs',
        paragraphs: [
          'Pricing follows the length of the source, not the number of clips. One credit is one minute of uploaded video, rounded up per upload, so a 60-minute episode costs 60 credits however many clips you export from it.',
          'The Advanced plan at $17 a month includes 400 credits — about six episodes — and every paid plan exports clean 1080p with no watermark. Failed analysis is refunded to your monthly balance automatically.',
        ],
      },
    ],
  },
  {
    slug: 'punch-clean-or-karaoke-caption-style',
    title: 'Punch, Clean or Karaoke: choosing a caption style for short clips',
    description:
      'Punch is for energy, Clean is for clarity, Karaoke helps viewers follow word by word. Learn how the three TrimPulse caption styles differ and how to pick one for each clip.',
    date: '2026-12-16',
    author: AUTHOR,
    authorRole: ROLE,
    readingMinutes: 3,
    category: 'Captions',
    keywords: ['caption styles', 'short video captions', 'word timed captions', 'karaoke captions', 'Punch Clean Karaoke'],
    lead: 'Punch, Clean and Karaoke are the three word-timed caption styles in TrimPulse. Punch uses bold uppercase lettering with a yellow highlight on the spoken word and suits fast, high-energy clips. Clean puts sentence-case text in a solid box for a professional look. Karaoke uses uppercase lettering with a mint highlight that tracks the spoken word, which helps viewers follow narration.',
    takeaways: [
      'Punch brings energy; Clean brings clarity; Karaoke helps viewers follow along.',
      'All three styles are included on every plan, including Free.',
      'The studio preview shows the style before you export.',
      'Every export also includes an SRT file for native platform captions.',
    ],
    sections: [
      {
        heading: 'Why captions matter on short clips',
        paragraphs: [
          'Short-video feeds autoplay muted, so many viewers meet your clip with the sound off. Captions carry the hook in those first seconds. Good captions do more than repeat the audio: they appear in step with the voice and hold attention on the strongest words.',
          'In TrimPulse, captions follow your speech word by word. Punch and Karaoke highlight the word being spoken; Clean keeps the sentence steady inside a box. You can also turn captions off when you want a clean cut.',
        ],
      },
      {
        heading: 'Punch: for energy and talking-head clips',
        paragraphs: [
          'Punch sets captions in Anton, uppercase, with a thick black outline and a yellow highlight on the active word. It is the loudest of the three and reads well on busy footage.',
          'Reach for Punch when the clip is a hot take, a reaction, a story with a twist, or anything where pace and punch matter more than polish. It also works well when the speaker talks fast.',
        ],
      },
      {
        heading: 'Clean: for authority and clarity',
        paragraphs: [
          'Clean sets sentence-case text in Barlow Condensed inside a dark box. It is the most readable style at a glance, and it looks at home on professional and educational content.',
          'Choose Clean for lessons, tutorials, coaching, finance and business topics, or whenever the words matter more than the delivery. It also suits clips that will sit next to your own branding on a profile grid.',
        ],
      },
      {
        heading: 'Karaoke: for narration and explainers',
        paragraphs: [
          'Karaoke uses bold uppercase lettering with the spoken word highlighted in mint. The highlight moves with your voice, so viewers can follow a list, a recipe, a process or a piece of narration without losing their place.',
          'It suits step-by-step clips, listicles and calm explainers. Because it demands a little more attention from the viewer, it works best on clips that stay within the 25–45 second range.',
        ],
      },
      {
        heading: 'How to choose a style per clip',
        bullets: [
          'Hot takes, reactions and funny moments: Punch.',
          'Lessons, tutorials and professional topics: Clean.',
          'Lists, how-tos and narration: Karaoke.',
          'One series at a time: keep the same style across clips so your posts feel consistent.',
          'Undecided: open the clip in the studio and flip between styles before you export.',
          'For any style: word timing comes from the transcript, so check names and jargon that speech-to-text may mishear.',
          'For any style: if captions fight the footage, turn them off and export a clean cut.',
          'For any style: every export includes an SRT file, so you can also use the platform’s own caption renderer if you prefer.',
          'For any style: captions are fixed into the MP4 during export, so the preview you approve is the clip you download.',
        ],
      },
      {
        heading: 'Matching caption style to your plan',
        paragraphs: [
          'All three caption styles are included on every plan, including Free. The Free plan renders at 720p with a small watermark; Starter and every plan above it export clean 1080p with no watermark.',
          'The style you pick does not change the price. One credit is one minute of uploaded video, rounded up per upload, and exports are included.',
        ],
      },
    ],
  },
  {
    slug: '9-16-1-1-16-9-aspect-ratio-guide',
    title: '9:16, 1:1 or 16:9: which aspect ratio for YouTube Shorts, TikTok and Reels',
    description:
      'Use 9:16 for Shorts, TikTok and Reels, 1:1 for feed posts, and 16:9 for standard YouTube uploads and embeds. Here is how each ratio works and how to export all three from one clip.',
    date: '2026-12-13',
    author: AUTHOR,
    authorRole: ROLE,
    readingMinutes: 3,
    category: 'Export',
    keywords: ['9:16 vs 1:1 vs 16:9', 'aspect ratio for Shorts', 'vertical video', 'TikTok dimensions', 'Reels aspect ratio'],
    lead: 'Use 9:16 vertical for YouTube Shorts, TikTok and Instagram Reels, 1:1 square for feed posts, and 16:9 landscape for standard YouTube uploads, embedded players and presentations. The same clip can be reframed and exported in all three formats in TrimPulse, so you choose the ratio per placement instead of committing to one.',
    takeaways: [
      '9:16 vertical is the default for Shorts, TikTok and Reels.',
      '1:1 square fits feed-first placements and sits between vertical and landscape.',
      '16:9 is for standard YouTube, embeds and presentation screens.',
      'One TrimPulse clip exports in all three ratios, with a focus slider to set what stays in frame.',
    ],
    sections: [
      {
        heading: '9:16 vertical: the short-video default',
        paragraphs: [
          'Vertical video fills the screen on YouTube Shorts, TikTok and Instagram Reels. It is the format those feeds are built around, and the one viewers expect from a short clip.',
          'At 1080p TrimPulse exports 9:16 at 1080 × 1920; the Free plan exports 720 × 1280 with a small watermark. Pair vertical framing with word-timed captions and a 25–45 second cut for the format these feeds reward.',
        ],
      },
      {
        heading: '1:1 square: fits feeds and works anywhere',
        paragraphs: [
          'Square video takes less vertical space in a feed and works across placements that crop tall video. At 1080p the export is 1080 × 1080; on Free it is 720 × 720.',
          'Use 1:1 for feed-first posts, photo-style grids or when you want one master that sits between vertical and landscape. It also works well when the speaker moves across the frame and a tall crop feels too tight.',
        ],
      },
      {
        heading: '16:9 landscape: long-form and embeds',
        paragraphs: [
          'Landscape is the format of standard YouTube uploads, embedded players on websites and blogs, presentations and webinars. At 1080p the export is 1920 × 1080; on Free it is 1280 × 720.',
          'If your source video was recorded in 16:9, a landscape export keeps the full frame without cropping the sides. It is the right choice for clips that will live on a page or in a deck rather than in a short-video feed.',
        ],
      },
      {
        heading: 'What reframing does to your footage',
        paragraphs: [
          'A 16:9 recording reframed to 9:16 is cropped on the left and right. TrimPulse adds a focus slider to the studio, so you choose where that crop sits and keep the speaker in frame. Square uses a middle crop, and landscape from a 16:9 source keeps the full width.',
          'A vertical source behaves the other way around: vertical keeps the full frame, while square and landscape crop the top and bottom. Check the preview before export whenever a subject sits near an edge.',
        ],
      },
      {
        heading: 'How to export all three from one clip',
        bullets: [
          'Open the clip in the TrimPulse studio.',
          'Choose 9:16, 1:1 or 16:9 from the aspect controls.',
          'Set where the clip starts and ends, then drag the focus slider until the framing looks right.',
          'Pick a caption style and, if you want one, background music that lowers under your voice.',
          'Export the MP4 with its SRT file and cover image.',
          'Switch the aspect and export again. Your original file is never modified.',
        ],
      },
      {
        heading: 'The short version: ratios, resolution and limits',
        bullets: [
          'Shorts, TikTok and Reels: 9:16.',
          'Feed-first posts and grids: 1:1.',
          'Standard YouTube, embeds and decks: 16:9.',
          'Not sure where a clip will live? Export all three; edits and exports are included in your plan.',
          'Free exports at 720p with a small watermark.',
          'Starter and every paid plan above it export clean 1080p with no watermark.',
          'Upload limits grow with the plan, from 300 MB and 15 minutes on Free to 3 GB and 8 hours on Studio.',
          'Every export includes an MP4, an SRT subtitle file and a cover JPG.',
        ],
      },
    ],
  },
  {
    slug: 'one-credit-one-minute-pricing',
    title: 'One credit = one minute: how TrimPulse pricing works (and why it is simple)',
    description:
      'One credit buys one minute of uploaded source video, rounded up per upload. See what is included, when credits are charged, how refunds work, and how the six plans compare.',
    date: '2026-12-11',
    author: AUTHOR,
    authorRole: ROLE,
    readingMinutes: 3,
    category: 'Pricing',
    keywords: ['TrimPulse pricing', 'credit pricing', 'AI video editor pricing', 'how credits work'],
    lead: 'TrimPulse prices video by the minute of source material: one credit is one minute of uploaded video, rounded up per upload. A 12-minute video costs 12 credits and a 42-minute podcast costs 42 credits. Edits, caption styles, music and exports are included, and failed analysis is refunded to your monthly balance.',
    takeaways: [
      '1 credit = 1 minute of uploaded source video, rounded up per upload.',
      'Edits, caption styles, music, re-renders and exports cost no extra credits.',
      'Failed analysis is refunded automatically; failed exports never cost credits.',
      'Credits reset on the 1st of each month (UTC) and do not roll over.',
    ],
    sections: [
      {
        heading: 'How the meter works',
        paragraphs: [
          'Credits are deducted when an upload is accepted, after the file is confirmed to be a readable video within your plan limits. Each upload is rounded up to the next whole minute: a 12-minute-10-second video costs 13 credits, and a 59-second clip costs 1 credit.',
          'If a file is rejected — wrong format, too large, too long, or more than your remaining credits — nothing is charged.',
        ],
      },
      {
        heading: 'What is included in the credit',
        bullets: [
          'Word-timed captions in all three styles and every re-render.',
          'Reframing to 9:16, 1:1 and 16:9 with the focus slider.',
          'All three original music tracks, with volume control and automatic lowering under speech.',
          'Trim changes, undo and redo, and autosave.',
          'The MP4 export, its SRT subtitle file and the cover JPG.',
        ],
      },
      {
        heading: 'What happens when a job fails',
        paragraphs: [
          'A failed export never costs credits, because exports are included in your plan. If the analysis fails after credits were charged, that upload’s credits are returned to your monthly balance automatically. You can see the refund in your usage total in Settings.',
        ],
      },
      {
        heading: 'When credits reset',
        paragraphs: [
          'Credits reset on the 1st of each month (UTC) and unused credits do not roll over. Your remaining credits and reset date are shown in the studio header and on the Settings page, and plan limits are enforced by the server, not just listed on the pricing page.',
        ],
      },
      {
        heading: 'The plans at a glance',
        bullets: [
          'Free — $0: 15 credits each month, 3 clips per upload, 720p with a small watermark, 2.5 GB storage.',
          'Starter — $8 a month (or $2 a week, $79 a year): 120 credits, 4 clips per upload, clean 1080p, 25.5 GB storage.',
          'Advanced — $17 a month (or $4 a week, $169 a year): 400 credits, 6 clips per upload, 100.5 GB storage.',
          'Creator — $35 a month (or $8 a week, $349 a year): 1,000 credits, 8 clips per upload, 250.5 GB storage.',
          'Professional — $59 a month (or $15 a week, $590 a year): 2,500 credits, 10 clips per upload, 500.5 GB storage.',
          'Studio — $68 a month (or $18 a week, $690 a year): 6,000 credits, 12 clips per upload, 1,000.5 GB storage.',
        ],
        paragraphs: [
          'All three caption styles, all music tracks and every aspect ratio are included on every plan, including Free. The plan changes how much video you can run through the studio and how large your uploads and library can be.',
        ],
      },
      {
        heading: 'Why a per-minute credit is simpler, and how billing works',
        paragraphs: [
          'Many editing tools charge different credits for different actions: one price to upload, another to export, another for AI features. You need a calculator before you upload anything.',
          'TrimPulse has one unit. You can compare “how much video do I record in a month” directly with the size of a plan. Two 30-minute uploads a week is about 240 minutes a month, which fits Advanced at 400. An hour-long weekly podcast is about 240 minutes too. One daily 20-minute recording is around 600 minutes, which fits Creator.',
          'Paid plans are subscriptions in USD, billed weekly, monthly or yearly through Stripe. Yearly billing costs the least per month. Every plan is self-serve: choose a plan and a billing period in the app, and upgrades, downgrades and cancellations are handled in the billing portal. Card details are entered on Stripe’s checkout page and never reach TrimPulse servers.',
          'When a paid subscription ends, the account returns to Free limits at the end of the billing period and your existing files stay in your library. Unused credits do not roll over, and failed analysis does not cost you anything.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-read-a-clip-score',
    title: 'How to read a clip score (and why it is not a view prediction)',
    description:
      'A TrimPulse clip score rates a clip on its transcript using readable rules. Here is what it measures, what it cannot know, and how to use it to choose which clips to post.',
    date: '2026-12-08',
    author: AUTHOR,
    authorRole: ROLE,
    readingMinutes: 3,
    category: 'Moment finder',
    keywords: ['clip score', 'how to pick clips', 'AI clip selection', 'virality score'],
    lead: 'A TrimPulse clip score is a 0–100 rating of a clip’s transcript, built from readable rules: whether it opens with a question or strong phrase, uses specific numbers and direct “you” language, runs a sensible length and ends on a complete thought. It is a sorting aid, not a prediction of views, engagement or income.',
    takeaways: [
      'The score comes from transcript rules you can read beside every clip.',
      'A high score means the clip reads well on paper — not that it will go viral.',
      'Use the score to decide which clips to review first, then trust your own judgment.',
      'Review the first seconds, the ending, the captions and the framing before posting.',
    ],
    sections: [
      {
        heading: 'What the score measures',
        paragraphs: ['TrimPulse looks at each promising moment in the transcript and checks a short list of signals:'],
        bullets: [
          'An opening question that makes a viewer curious.',
          'A strong opening phrase, such as “nobody” or “the biggest mistake”.',
          'Specific numbers that make a claim concrete.',
          'Direct “you” language that speaks to one viewer.',
          'Length in the 25–45 second range that most Shorts use.',
          'An ending on a complete thought instead of a cut-off sentence.',
        ],
      },
      {
        heading: 'What the score cannot know',
        paragraphs: [
          'The score does not know your audience. It does not know what else is in the feed, what your thumbnail and title will look like, or what is trending the day you post. It cannot see how you deliver the line, or whether your followers care about the topic.',
          'That is why a high score is not a promise. It means the clip reads well on paper. Audience, topic, timing and distribution still decide how it performs.',
        ],
        quote: 'The score tells you which clip to watch first. You decide whether it is worth posting.',
      },
      {
        heading: 'How to use the score in practice',
        bullets: [
          'Sort clips by score so the strongest moments sit at the top.',
          'Read the reasons first. If the reasons sound wrong for your audience, overrule the score.',
          'Shortlist three to six clips per long video instead of posting every pick.',
          'A quieter, more specific moment with a lower score can still be your best post. You know your audience.',
          'Give every shortlisted clip a quick watch before export.',
        ],
      },
      {
        heading: 'Where the reasons come from',
        paragraphs: [
          'Reasons are generated from a sentence-level analysis of the transcript, not from a black box. That is why every pick can show you its work: “Opens with a direct question”, “31s — in the 25–45s range”, “Ends on a complete thought”.',
          'Because the analysis runs on transcribed words, names and jargon can be misheard. If the operator enables the optional AI editor, only transcript text is sent to the language model — never your video or audio.',
        ],
      },
      {
        heading: 'A 60-second review of any clip',
        bullets: [
          'Do the first three seconds make sense on their own?',
          'Does the clip end on a complete thought?',
          'Are the captions readable with the sound off?',
          'Does the framing keep the speaker in frame at 9:16, 1:1 or 16:9?',
          'Does the background music sit under the voice, or fight it?',
          'Does the title and hook describe what the clip actually says?',
        ],
      },
      {
        heading: 'The honest bottom line',
        paragraphs: [
          'Any tool that promises a view count from a transcript is guessing. TrimPulse shows you a transparent reading of the clip and the reasons behind it, so you can sort faster and stay the editor.',
          'The Free plan includes 15 credits each month to try it on one video. Paid plans start at $8 a month with clean 1080p exports, and failed analysis is refunded to your monthly balance.',
        ],
      },
    ],
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug);
}

export function relatedPosts(slug: string, limit = 2): BlogPost[] {
  return POSTS.filter((p) => p.slug !== slug).slice(0, limit);
}
