import { useCallback } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Button } from '@/components/Button';
import { LoadError } from '@/components/LoadError';
import { t } from '@/lib/messages';
import { useOnReturn } from '@/lib/useOnReturn';
import { useShown } from '@/lib/useShown';
import { readTodos, type Todo } from './todos';

function TodoCard({ title, line, action, href }: Todo) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-group border border-line bg-card py-3 pr-3 pl-3.5">
      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-accent" />
      <p className="min-w-0 flex-[1_1_8rem] wrap-anywhere">
        <span className="block text-secondary font-semibold">{title}</span>
        <span className="block text-[0.8125rem] text-ink-2">{line}</span>
      </p>
      <span className="ml-auto">
        <Button href={href} label={t('myGames.actionLabel', { action, line })}>
          {action}
        </Button>
      </span>
    </li>
  );
}

/** What waits for the player, whichever tab is open. Nothing shows when nothing does. */
export function TodoList() {
  const { id } = useAccount();
  const read = useCallback(() => readTodos(id), [id]);
  const { shown, reload, retry } = useShown(read);
  useOnReturn(reload);
  if (!shown) return null;
  if ('error' in shown) {
    return (
      <div className="pt-5">
        <LoadError error={shown.error} onRetry={retry} />
      </div>
    );
  }
  if (shown.value.length === 0) return null;
  return (
    <section aria-labelledby="my-games-todo" className="px-4 pt-3.5 pb-1">
      <h2 id="my-games-todo" className="sr-only">
        {t('myGames.todo')}
      </h2>
      <ul className="grid gap-2">
        {shown.value.map((todo) => (
          <TodoCard key={todo.id} {...todo} />
        ))}
      </ul>
    </section>
  );
}
