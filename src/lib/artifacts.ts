export const gintiExample = 'I build systems, write things down,\nand make a little noise.';
export function countText(text: string) {
  return { words: text.trim() ? text.trim().split(/\s+/u).length : 0, lines: text.length ? text.split(/\r\n|\r|\n/u).length : 0, characters: Array.from(text).length };
}
export function trackingOutput(x: number, y: number) {
  const horizontal = x < 45 ? 'LEFT' : x > 55 ? 'RIGHT' : '';
  const vertical = y < 45 ? 'UP' : y > 55 ? 'DOWN' : '';
  return [horizontal, vertical].filter(Boolean).join(' + ') || 'HOLD';
}
