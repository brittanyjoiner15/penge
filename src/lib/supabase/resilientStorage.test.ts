import { describe, expect, it, vi } from 'vitest';
import { createResilientStorage } from './resilientStorage';

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    data,
    storage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    } as unknown as Storage,
  };
}

describe('createResilientStorage', () => {
  it('reads and writes through to the backing storage', () => {
    const { data, storage } = fakeStorage();
    const s = createResilientStorage(storage);
    s.setItem('k', 'v');
    expect(data.get('k')).toBe('v');
    expect(s.getItem('k')).toBe('v');
  });

  it('falls back to memory when the backing storage is wiped', () => {
    const { data, storage } = fakeStorage();
    const onFallback = vi.fn();
    const s = createResilientStorage(storage, onFallback);
    s.setItem('k', 'v');
    data.clear(); // browser wiped localStorage mid-session
    expect(s.getItem('k')).toBe('v');
    expect(onFallback).toHaveBeenCalledWith('k');
    // and it restores the value into the backing storage
    expect(data.get('k')).toBe('v');
  });

  it('falls back to memory when the backing storage throws', () => {
    const s = createResilientStorage({
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {},
    } as unknown as Storage);
    s.setItem('k', 'v');
    expect(s.getItem('k')).toBe('v');
  });

  it('removeItem clears memory too, so sign-out still works', () => {
    const { storage } = fakeStorage();
    const s = createResilientStorage(storage);
    s.setItem('k', 'v');
    s.removeItem('k');
    expect(s.getItem('k')).toBeNull();
  });
});
