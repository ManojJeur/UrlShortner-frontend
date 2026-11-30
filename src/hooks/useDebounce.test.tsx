import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebounce } from './useDebounce';

describe('useDebounce', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('waits 400ms and only publishes the final rapid input, including deletion and clearing', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value), { initialProps: { value: 'a' } });
    expect(result.current).toBe('a');
    rerender({ value: 'ab' });
    act(() => vi.advanceTimersByTime(250));
    rerender({ value: 'a' }); // Backspace
    act(() => vi.advanceTimersByTime(250));
    expect(result.current).toBe('a');
    rerender({ value: '' }); // Clear all
    act(() => vi.advanceTimersByTime(399));
    expect(result.current).toBe('a');
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe('');
  });

  it('cleans pending timers when the consumer unmounts', () => {
    const { unmount } = renderHook(() => useDebounce('query'));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
