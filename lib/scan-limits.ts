// Upload limits for receipt photos, shared by the browser (checked before
// uploading) and the server (checked again, because anyone can call a
// server action directly and skip the browser's checks).

/** The photo as picked or taken, before the browser shrinks it. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

/** What actually reaches the server, after shrinking. */
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

/** Image types OpenAI accepts that we send. */
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
