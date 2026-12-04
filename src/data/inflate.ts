/** Inflates raw DEFLATE bytes (no zlib or gzip header), as the legacy app stored its large grids. */
export async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** True when the browser can inflate the map grids. Old browsers get a note instead of a blank map. */
export const canInflate = (): boolean => typeof DecompressionStream !== 'undefined'
