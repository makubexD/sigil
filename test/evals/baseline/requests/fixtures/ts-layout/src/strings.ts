export function collapseDashes(text: string): string {
  return text.replace(/-+/g, '-').replace(/^-|-$/g, '');
}
