import { describe, it, expect } from 'vitest';
import { shouldShow } from './gallery.ts';

describe('shouldShow', () => {
  it('shows everything when the active filter is "all"', () => {
    expect(shouldShow('transcription', 'all')).toBe(true);
    expect(shouldShow('admin', 'all')).toBe(true);
  });
  it('shows only items whose category matches the active filter', () => {
    expect(shouldShow('transcription', 'transcription')).toBe(true);
    expect(shouldShow('admin', 'transcription')).toBe(false);
  });
});
