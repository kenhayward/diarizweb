export interface Shot {
  src: string;      // e.g. '/screenshots/transcript.png'
  title: string;
  caption: string;
  category: 'transcription' | 'ai' | 'speakers' | 'admin';
}

export const categories = [
  { key: 'all', label: 'All' },
  { key: 'transcription', label: 'Transcription' },
  { key: 'ai', label: 'AI & chat' },
  { key: 'speakers', label: 'Speakers' },
  { key: 'admin', label: 'Admin' },
];

export const shots: Shot[] = [
  { src: '/screenshots/transcript.png', title: 'Speaker-labelled transcript', caption: 'Timestamped segments you can rename, edit, translate, and play back per speaker.', category: 'transcription' },
  { src: '/screenshots/speakers.png', title: 'Speakers & talk time', caption: 'Per-speaker segment counts, total talk time, and one-click reassignment.', category: 'speakers' },
  { src: '/screenshots/minutes.png', title: 'Meeting minutes', caption: 'Templated, WYSIWYG-editable minutes generated from your chosen meeting type.', category: 'ai' },
  { src: '/screenshots/chat.png', title: 'Chat across meetings', caption: 'Streaming, cited answers across your whole library that link to the exact moment.', category: 'ai' },
  { src: '/screenshots/actions.png', title: 'Action items', caption: 'Auto-extracted Action / Actor / Deadline, tracked and done-marked across meetings.', category: 'transcription' },
  { src: '/screenshots/admin.png', title: 'Calendar & people', caption: 'Link recordings to meetings, manage enrolled voiceprints, users, and quotas.', category: 'admin' },
];
