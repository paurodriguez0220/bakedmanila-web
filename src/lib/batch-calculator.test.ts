import { describe, expect, it } from 'vitest';
import { batchesNeeded, formatQuantity } from './batch-calculator';

describe('batchesNeeded', () => {
  it('rounds up when pieces do not divide evenly', () => {
    expect(batchesNeeded(20, 8)).toBe(3);
  });

  it('returns the exact quotient when pieces divide evenly', () => {
    expect(batchesNeeded(24, 8)).toBe(3);
  });

  it('needs one batch for fewer pieces than one yield', () => {
    expect(batchesNeeded(1, 8)).toBe(1);
  });

  it('returns zero batches for zero pieces', () => {
    expect(batchesNeeded(0, 8)).toBe(0);
  });
});

describe('formatQuantity', () => {
  it('drops trailing zeros', () => {
    expect(formatQuantity(750)).toBe('750');
    expect(formatQuantity(2.5)).toBe('2.5');
  });

  it('keeps two significant decimals', () => {
    expect(formatQuantity(1.25)).toBe('1.25');
  });

  it('rounds floating point artifacts from scaling', () => {
    expect(formatQuantity(0.1 * 3)).toBe('0.3');
  });
});
