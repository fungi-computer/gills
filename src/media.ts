/**
 * How every host reads a widget picture: always the small re-encode of an image,
 * never an original file, and never more of it than this, whatever an App's row
 * claims.
 */
export const gillThumbnailByteLimit = 1024 * 1024;

/** The file read's query. Twice a tile's widest CSS size, for dense screens. */
export function gillThumbnailQuery(path: string): URLSearchParams {
  return new URLSearchParams({ path, width: "256", format: "webp" });
}

/** Refusals about this one file (not an image, gone, too large): just no picture. */
const noPicture = new Set([400, 404, 413]);

/**
 * A thumbnail reply as a Blob, or null when this file has no picture to draw. A
 * declared length over the limit is refused unread; otherwise the bytes are
 * counted as they arrive and the download is cancelled at the limit. Any other
 * refusal throws the host's own reason.
 */
export async function readGillThumbnail(
  response: Response,
  refusal: (response: Response) => Promise<Error>,
): Promise<Blob | null> {
  if (!response.ok && !noPicture.has(response.status))
    throw await refusal(response);
  if (
    !response.ok ||
    Number(response.headers.get("content-length")) > gillThumbnailByteLimit
  ) {
    await response.body?.cancel();
    return null;
  }
  const type = response.headers.get("content-type") ?? "";
  const reader = response.body?.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let bytes = 0;
  while (reader) {
    const next = await reader.read();
    if (next.done) break;
    bytes += next.value.byteLength;
    if (bytes > gillThumbnailByteLimit) {
      await reader.cancel();
      return null;
    }
    chunks.push(next.value);
  }
  return new Blob(chunks, { type });
}
