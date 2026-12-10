import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToday } from './useToday';

afterEach(() => vi.useRealTimers());

describe('useToday', () => {
  it('atualiza quando o app volta a ficar visível no dia seguinte', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 31, 23, 50));
    const { result } = renderHook(() => useToday());
    expect(result.current).toBe('2026-12-31');
    vi.setSystemTime(new Date(2027, 0, 1, 8, 0));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(result.current).toBe('2027-01-01');
  });
});
