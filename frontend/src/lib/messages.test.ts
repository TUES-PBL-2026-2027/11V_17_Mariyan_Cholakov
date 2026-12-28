import { describe, expect, it } from 'vitest';
import { aroundName, createTranslator, t } from './messages';

const translate = createTranslator({
  greeting: { named: 'Hello {name}, {count} new' },
});

describe('t', () => {
  it('returns the text of a nested key', () => {
    const key = 'app.name';

    const text = t(key);

    expect(text).toBe('Deuce');
  });

  it('fills every placeholder with its parameter', () => {
    const params = { name: 'Ivan', count: 0 };

    const text = translate('greeting.named', params);

    expect(text).toBe('Hello Ivan, 0 new');
  });

  it('throws when a parameter is missing', () => {
    const params = { name: 'Ivan' };

    const act = () => translate('greeting.named', params);

    expect(act).toThrow('needs the parameter count');
  });

  it('throws on a key that is not in the messages', () => {
    const key = 'app.missing' as 'app.name';

    const act = () => t(key);

    expect(act).toThrow('Unknown message: app.missing');
  });
});

describe('aroundName', () => {
  it('gives the text on each side of the name', () => {
    const parts = aroundName('notifications.joined');

    expect(parts).toEqual(['', ' joined your game.']);
  });
});
