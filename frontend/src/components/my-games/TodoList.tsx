import Link from 'next/link';
import { useCallback } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { LoadError } from '@/components/LoadError';
import { t } from '@/lib/messages';
import { useOnReturn } from '@/lib/useOnReturn';
import { useShown } from '@/lib/useShown';
import { readTodos, type Todo } from './todos';

// The whole row is the target; the capsule only says what a tap does.
function TodoRow({ title, line, action, href }: Todo) {
  return (
    <li className="border-b border-line">
      <Link
        href={href}
        className="-mx-2 flex min-h-16 flex-wrap items-center gap-3 rounded-small px-2 py-3 transition-colors hover:bg-fill/60 active:bg-fill"
      >
        <span className="min-w-0 flex-[1_1_8rem] wrap-anywhere">
          <span className="block text-row">{title}</span>
          <span className="mt-0.5 block text-[0.8125rem] text-ink-2 tabular-nums">{line}</span>
        </span>
        <span className="ml-auto inline-flex min-h-8 items-center rounded-full bg-gradient-to-b from-btn-top to-btn px-4 text-secondary font-bold text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.22)]">
          {action}
        </span>
      </Link>
    </li>
  );
}

interface TodoListProps {
  /** For a screen that is about something else, where a failed read is not worth a message. */
  isQuiet?: boolean;
}

/** What waits for the player. Nothing shows when nothing does. */
export function TodoList({ isQuiet }: TodoListProps) {
  const { id } = useAccount();
  const read = useCallback(() => readTodos(id), [id]);
  const { shown, reload, retry } = useShown(read);
  useOnReturn(reload);
  if (!shown) return null;
  if ('error' in shown) {
    if (isQuiet) return null;
    return (
      <div className="pt-5">
        <LoadError error={shown.error} onRetry={retry} />
      </div>
    );
  }
  if (shown.value.length === 0) return null;
  return (
    <section aria-labelledby="my-games-todo" className="px-4 pt-4 pb-2">
      <h2 id="my-games-todo" className="text-section">
        {t('myGames.todo')}
      </h2>
      <ul className="grid">
        {shown.value.map((todo) => (
          <TodoRow key={todo.id} {...todo} />
        ))}
      </ul>
    </section>
  );
}
