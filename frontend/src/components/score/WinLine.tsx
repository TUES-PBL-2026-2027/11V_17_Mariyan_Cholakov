import type { winText } from './names';

export function WinLine({ who, count }: ReturnType<typeof winText>) {
  return (
    <p className="wrap-anywhere">
      {who} <b className="whitespace-nowrap tabular-nums">{count}</b>
    </p>
  );
}
