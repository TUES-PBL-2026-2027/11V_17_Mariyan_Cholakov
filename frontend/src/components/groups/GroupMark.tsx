import { initials } from '@/lib/initials';

/** A group's square mark, which sets it apart from a player's round one. */
export function GroupMark({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-gradient-to-b from-btn-top to-btn text-[0.8125rem] font-bold tracking-[0.02em] text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_2px_8px_-2px_rgb(184_64_36/0.3)]"
    >
      {initials(name)}
    </span>
  );
}
