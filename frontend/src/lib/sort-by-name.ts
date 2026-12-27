// The district names are Bulgarian whatever language the app is in.
const BULGARIAN = new Intl.Collator('bg');

export function sortByName<Named extends { name: string }>(list: readonly Named[]): Named[] {
  return [...list].sort((a, b) => BULGARIAN.compare(a.name, b.name));
}
