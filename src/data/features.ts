export interface Feature {
  icon: string;
  title: string;
  blurb: string;
}

export const features: Feature[] = [
  { icon: '\u{1F3A4}', title: 'Transcribe & diarize', blurb: 'WhisperX large-v3 with word-level timestamps and pyannote speaker diarization - editable, playable, speaker-labelled segments.' },
  { icon: '\u{1F464}', title: 'Identify speakers', blurb: 'Enrol a voice once and Diariz recognises that person across every later recording - ECAPA voiceprints in pgvector.' },
  { icon: '\u{1F4DD}', title: 'Summaries & minutes', blurb: 'Templated meeting minutes from reusable meeting types, an editable WYSIWYG editor, and one-click email.' },
  { icon: '\u{1F4AC}', title: 'Chat across meetings', blurb: 'Ask questions across your whole library with streaming, cited answers that link back to the exact moment.' },
  { icon: '\u{1F50D}', title: 'Semantic search', blurb: 'Optional embeddings give hybrid vector + keyword search, so a concept finds the right moment even without the words.' },
  { icon: '✅', title: 'Action items', blurb: 'Auto-extracted Action / Actor / Deadline, managed across every meeting, done-tracked, and folded into minutes.' },
  { icon: '\u{1F4C5}', title: 'Calendar-aware', blurb: 'Link recordings to the meeting they belong to - Google Calendar and any public iCal feed, colour-coded.' },
  { icon: '\u{1F916}', title: 'Connect Claude (MCP)', blurb: 'A built-in Model Context Protocol server lets Claude answer from your own transcripts - OAuth or a personal token.' },
  { icon: '\u{1F512}', title: 'Multi-user & private', blurb: 'Role-based access, per-user data isolation, storage quotas, backup/restore - all inside your own network.' },
];
