import { initials } from '@/lib/initials';

/** A group's square mark, which sets it apart from a player's round one. */
export function GroupMark({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-btn text-[0.875rem] font-bold tracking-[0.02em] text-on-btn"
    >
      {initials(name)}
    </span>
  );
}
