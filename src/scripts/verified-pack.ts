// The page and the downloaded pack must come from the same build, including
// when only the source catalogue changed between two blueprint revisions.
export async function verifiedPack(response: Response, expected?: string): Promise<string> {
  if (!response.ok || !expected || !/^[0-9a-f]{64}$/.test(expected)) throw new Error('Missing starter pack or digest');
  const bytes = await response.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const actual = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (actual !== expected) throw new Error('The starter pack and guide differ');
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
