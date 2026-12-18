export const DISCORD_MESSAGE_LIMIT = 2000;

export function splitMessage(text: string): string[] {
  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > DISCORD_MESSAGE_LIMIT) {
    let end = DISCORD_MESSAGE_LIMIT;
    if (isHighSurrogate(remaining.charCodeAt(end - 1))) end--;

    const boundary = findBoundary(remaining, end);
    if (boundary > 0) end = boundary;
    chunks.push(remaining.slice(0, end));
    remaining = remaining.slice(end);
  }

  if (remaining.length > 0) chunks.push(remaining);
  return chunks;
}

function findBoundary(text: string, limit: number): number {
  const minimum = Math.floor(limit * 0.6);
  const region = text.slice(minimum, limit);
  const match = /\n\n|\n|[.!?](?=\s|$)\s*|[。！？]\s*|\s+/g;
  let boundary = -1;
  for (const found of region.matchAll(match)) {
    boundary = minimum + found.index! + found[0].length;
  }
  return boundary;
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}
