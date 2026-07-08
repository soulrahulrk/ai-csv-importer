import { describe, expect, it } from 'vitest';
import { CRM_STATUS_VALUES } from '@csv-importer/shared';
import { confidenceTone, statusLabel, STATUS_BADGE_STYLES } from '@/lib/crm-display';

describe('statusLabel', () => {
  it('returns "Unclassified" for a blank status', () => {
    expect(statusLabel('')).toBe('Unclassified');
  });

  it('returns a human label for every allowed status value', () => {
    for (const status of CRM_STATUS_VALUES) {
      expect(statusLabel(status)).not.toBe('');
      expect(statusLabel(status)).not.toBe(status);
    }
  });
});

describe('STATUS_BADGE_STYLES', () => {
  it('has a style entry for every allowed status plus the blank state', () => {
    for (const status of CRM_STATUS_VALUES) {
      expect(STATUS_BADGE_STYLES[status]).toBeTruthy();
    }
    expect(STATUS_BADGE_STYLES['']).toBeTruthy();
  });
});

describe('confidenceTone', () => {
  it('classifies high confidence', () => {
    expect(confidenceTone(0.95).label).toBe('High');
  });

  it('classifies medium confidence', () => {
    expect(confidenceTone(0.6).label).toBe('Medium');
  });

  it('classifies low confidence', () => {
    expect(confidenceTone(0.2).label).toBe('Low');
  });

  it('treats the 0.8 and 0.5 boundaries as inclusive', () => {
    expect(confidenceTone(0.8).label).toBe('High');
    expect(confidenceTone(0.5).label).toBe('Medium');
  });
});
