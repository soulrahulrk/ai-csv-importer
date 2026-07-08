import { describe, expect, it } from 'vitest';
import { formatBytes, formatDateTime, formatDuration, formatNumber, formatPercentage } from '@/lib/formatters';

describe('formatDateTime', () => {
  it('returns an em dash for an empty value', () => {
    expect(formatDateTime('')).toBe('—');
  });

  it('returns the original string for an unparseable date', () => {
    expect(formatDateTime('not-a-date')).toBe('not-a-date');
  });

  it('formats a valid ISO date', () => {
    expect(formatDateTime('2026-05-13T14:20:48Z')).not.toBe('—');
  });
});

describe('formatDuration', () => {
  it('returns an em dash for null', () => {
    expect(formatDuration(null)).toBe('—');
  });

  it('formats sub-second durations in ms', () => {
    expect(formatDuration(450)).toBe('450ms');
  });

  it('formats multi-second durations', () => {
    expect(formatDuration(1500)).toBe('1.5s');
  });

  it('formats multi-minute durations', () => {
    expect(formatDuration(65_000)).toBe('1m 5s');
  });
});

describe('formatBytes', () => {
  it('formats bytes under 1KB as-is', () => {
    expect(formatBytes(512)).toBe('512 B');
  });

  it('formats kilobytes', () => {
    expect(formatBytes(2048)).toBe('2.0 KB');
  });

  it('formats megabytes', () => {
    expect(formatBytes(15 * 1024 * 1024)).toBe('15.0 MB');
  });
});

describe('formatNumber / formatPercentage', () => {
  it('formats large numbers with separators', () => {
    expect(formatNumber(12345)).toBe('12,345');
  });

  it('rounds percentages', () => {
    expect(formatPercentage(66.666)).toBe('67%');
  });
});
