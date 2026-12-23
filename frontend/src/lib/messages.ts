import en from '@/messages/en.json';

type Messages = { [key: string]: string | Messages };

/** Every dotted path of a message file that ends in a text. */
type MessageKey<M> = {
  [K in keyof M & string]: M[K] extends string ? K : `${K}.${MessageKey<M[K]>}`;
}[keyof M & string];

export type MessageParams = Record<string, string | number>;

const PLACEHOLDER = /\{(\w+)\}/g;

function findText(messages: Messages, key: string): string {
  let node: string | Messages | undefined = messages;
  for (const part of key.split('.')) {
    node = typeof node === 'object' ? node[part] : undefined;
  }
  if (typeof node !== 'string') throw new Error(`Unknown message: ${key}`);
  return node;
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
