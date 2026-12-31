// [PART: OPEN PACKED TEXT]
// The Bible text is packed (gzip, written as base64) so the app stays small.
// The browser itself can open it again; no library is needed.

export async function unzip(base64) {
  const bytes = Uint8Array.from(atob(base64), ch => ch.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
