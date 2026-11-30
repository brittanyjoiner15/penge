import { describe, expect, it } from 'vitest';
import { computeLevel, leveledUp, LEVEL_SIZE } from './levels';

describe('computeLevel', () => {
  it('starts at Level 1 with a full level to go at $0', () => {
    const l = computeLevel(0);
    expect(l.level).toBe(1);
    expect(l.amountIntoLevel).toBe(0);
    expect(l.amountToNextLevel).toBe(5000);
    expect(l.progressToNext).toBe(0);
    expect(l.nextLevelAt).toBe(5000);
  });

  it('is partway through Level 1 at $1,000 paid', () => {
    const l = computeLevel(1000);
    expect(l.level).toBe(1);
    expect(l.amountIntoLevel).toBe(1000);
    expect(l.amountToNextLevel).toBe(4000);
    expect(l.progressToNext).toBeCloseTo(0.2);
  });

  it('rolls to Level 2 exactly at the boundary', () => {
    const l = computeLevel(5000);
    expect(l.level).toBe(2);
    expect(l.currentLevelFloor).toBe(5000);
    expect(l.amountIntoLevel).toBe(0);
    expect(l.amountToNextLevel).toBe(5000);
  });

  it('places the $11k anchor case in Level 3', () => {
    // 150k original, 139k current => 11k paid off.
    const l = computeLevel(11000);
    expect(l.level).toBe(3);
    expect(l.currentLevelFloor).toBe(10000);
    expect(l.amountIntoLevel).toBe(1000);
    expect(l.amountToNextLevel).toBe(4000);
  });

  it('treats negative input as zero', () => {
    expect(computeLevel(-500).level).toBe(1);
    expect(computeLevel(-500).paidTotal).toBe(0);
  });

  it('exposes the level size', () => {
    expect(LEVEL_SIZE).toBe(5000);
  });
});

describe('leveledUp', () => {
  it('is true when a payment crosses a $5k boundary', () => {
    expect(leveledUp(4800, 5200)).toBe(true);
  });

  it('is false within the same level', () => {
    expect(leveledUp(5200, 5400)).toBe(false);
  });

  it('is true across multiple boundaries at once', () => {
    expect(leveledUp(4000, 11000)).toBe(true);
  });
});
