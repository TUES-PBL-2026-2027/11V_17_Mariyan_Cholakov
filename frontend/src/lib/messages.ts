import en from '@/messages/en.json';

type Messages = { [key: string]: string | Messages };

/** Every dotted path of a message file that ends in a text. */
type MessageKey<M> = {
  [K in keyof M & string]: M[K] extends string ? K : `${K}.${MessageKey<M[K]>}`;
}[keyof M & string];

export type MessageParams = Record<string, string | number>;

const PLACEHOLDER = /\{(\w+)\}/g;

// Only own keys, because parts of a key can come from the server.
function lookUp(messages: Messages, key: string): string | undefined {
  let node: string | Messages | undefined = messages;
  for (const part of key.split('.')) {
    node = typeof node === 'object' && Object.hasOwn(node, part) ? node[part] : undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

function findText(messages: Messages, key: string): string {
  const text = lookUp(messages, key);
  if (text === undefined) throw new Error(`Unknown message: ${key}`);
  return text;
}

function fill(text: string, key: string, params: MessageParams): string {
  return text.replace(PLACEHOLDER, (_, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Message ${key} needs the parameter ${name}`);
    return String(value);
  });
}

export function createTranslator<M extends Messages>(messages: M) {
  return (key: MessageKey<M>, params: MessageParams = {}): string =>
    fill(findText(messages, key), key, params);
}

export const t = createTranslator(en);

/** The text on each side of {name}, so that the name can be set apart. */
export function aroundName(key: Parameters<typeof t>[0]): [string, string] {
  const [before = '', after = ''] = t(key, { name: '{name}' }).split('{name}');
  return [before, after];
}

/** For a key built from data, where there may be no text. */
export function findMessage(key: string): string | undefined {
  return lookUp(en, key);
}
