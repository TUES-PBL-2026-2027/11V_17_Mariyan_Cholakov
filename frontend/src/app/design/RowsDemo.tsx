import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { GAMES, PLAYERS, ROWS, SECTIONS } from './content';
import { GallerySection } from './GallerySection';

function GameState({ state }: { state: (typeof GAMES)[number]['state'] }) {
  if (state === 'open') return <Button>{ROWS.join}</Button>;
  if (state === 'full') return <span className="text-secondary text-ink-2">{ROWS.full}</span>;
  return (
    <span className="flex items-center gap-2 text-secondary font-[650] text-green">
      <Icon name="check" size="small" />
      {ROWS.joined}
    </span>
  );
}

export function RowsDemo() {
  return (
    <GallerySection title={SECTIONS.rows}>
      <ul>
        {GAMES.map((game) => (
          <ListRow
            key={game.time}
            href="/design"
            leading={<span className="w-[62px] text-time tabular-nums">{game.time}</span>}
            title={game.club}
            meta={game.meta}
            trailing={<GameState state={game.state} />}
          />
        ))}
        {PLAYERS.map((player) => (
          <ListRow
            key={player.name}
            leading={<Avatar name={player.name} />}
            title={player.name}
            meta={player.district}
            trailing={<span className="text-row tabular-nums">{player.rating}</span>}
          />
        ))}
      </ul>
      <div className="flex items-center gap-4 px-4 pt-4">
        <Avatar name={ROWS.host} size="medium" />
        <Avatar name={ROWS.oneWordName} size="large" />
      </div>
    </GallerySection>
  );
}
