import { collapseDashes } from './strings.ts';

export function slugify(text: string): string {
  return collapseDashes(text.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}
