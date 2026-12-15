// Shrinks a receipt photo in the browser before it's uploaded.
//
// A phone photo is often 3-5 MB at 4000x3000 pixels. The model doesn't need
// that many pixels to read print, and uploading it from a kitchen with weak
// Wi-Fi is slow. Redrawing it onto a smaller canvas and saving that as a
// JPEG typically brings it down to a few hundred KB.

import { MAX_PHOTO_BYTES, MAX_UPLOAD_BYTES } from "@/lib/scan-limits";

/** Longest side after shrinking. Enough for small receipt print. */
const MAX_SIDE = 2048;

/** JPEG qualities to try, best first, until the file is small enough. */
const QUALITIES = [0.85, 0.7, 0.55];

export type PreparedPhoto = { ok: true; file: File } | { ok: false; error: string };

/**
 * Scales width x height down so the longest side is at most `max`, keeping
 * the shape. Never scales up. Pure, so it's tested without a browser.
 */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Checks the picked photo, then returns a smaller JPEG copy of it. */
export async function prepareReceiptPhoto(photo: File): Promise<PreparedPhoto> {
  if (!photo.type.startsWith("image/")) {
    return { ok: false, error: "That file isn't a photo." };
  }
  if (photo.size > MAX_PHOTO_BYTES) {
    return { ok: false, error: "That photo is over 5 MB. Try a smaller one." };
  }

  let bitmap: ImageBitmap;
  try {
    // "from-image" applies the rotation the camera saved in the photo's
    // metadata (EXIF), so a portrait photo doesn't arrive sideways.
    bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" });
  } catch {
    // Some formats (like HEIC outside Safari) can't be opened in a browser.
    return { ok: false, error: "Couldn't open that photo. Try a JPEG or PNG." };
  }

  const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return { ok: false, error: "Couldn't process that photo." };
  }
  // JPEG has no transparency: fill white first so a transparent PNG
  // doesn't turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close(); // free the full-size image's memory straight away

  for (const quality of QUALITIES) {
    const blob = await toJpeg(canvas, quality);
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      return { ok: true, file: new File([blob], "receipt.jpg", { type: "image/jpeg" }) };
    }
  }
  return { ok: false, error: "Couldn't make that photo small enough. Try another." };
}

// canvas.toBlob reports back through a callback; this wraps it in a Promise
// so it can be awaited.
function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}
