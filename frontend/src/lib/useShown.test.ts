import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from './api';
import { useShown } from './useShown';

/** A read that answers only when the test says so. */
function reads() {
  const asked: { answer: (value: string) => void; fail: (error: unknown) => void }[] = [];
  const read = vi.fn(
    () => new Promise<string>((answer, fail) => void asked.push({ answer, fail })),
  );
  return { read, asked };
}

async function arrived() {
  const { read, asked } = reads();
  const hook = renderHook(() => useShown(read));
  await act(async () => asked[0]!.answer('first'));
  return { hook, asked };
}

const valueOf = ({ result }: Awaited<ReturnType<typeof arrived>>['hook']) =>
  result.current.shown && 'value' in result.current.shown ? result.current.shown.value : null;

describe('useShown', () => {
  it('shows what was read', async () => {
    const { hook } = await arrived();

    expect(valueOf(hook)).toBe('first');
  });

  it('drops an older read that answers before the newer one', async () => {
    const { hook, asked } = await arrived();
    act(() => void hook.result.current.reload());
    act(() => void hook.result.current.reload());

    await act(async () => asked[1]!.answer('older'));

    expect(valueOf(hook)).toBe('first');
    await act(async () => asked[2]!.answer('newer'));
    expect(valueOf(hook)).toBe('newer');
  });

  it('drops an older read that answers after the newer one', async () => {
    const { hook, asked } = await arrived();
    act(() => void hook.result.current.reload());
    act(() => void hook.result.current.reload());

    await act(async () => asked[2]!.answer('newer'));
    await act(async () => asked[1]!.answer('older'));

    expect(valueOf(hook)).toBe('newer');
  });

  it('keeps the answer to an action over a read that began before it', async () => {
    const { hook, asked } = await arrived();
    act(() => void hook.result.current.reload());

    act(() => hook.result.current.show('changed'));
    await act(async () => asked[1]!.answer('older'));

    expect(valueOf(hook)).toBe('changed');
  });

  it('ignores the failure of an older read', async () => {
    const { hook, asked } = await arrived();
    act(() => void hook.result.current.reload());
    act(() => void hook.result.current.reload());

    await act(async () => asked[1]!.fail(new ApiError(404, {})));

    expect(valueOf(hook)).toBe('first');
  });
});
