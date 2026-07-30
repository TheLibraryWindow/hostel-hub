/** Traveller photo overrides for demo (data URL in localStorage). */

const EVENT = "hh-guest-photo";

function key(travellerId: string) {
  return `hh_guest_photo_v1_${travellerId}`;
}

export function getGuestPhotoOverride(travellerId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key(travellerId));
  } catch {
    return null;
  }
}

/** Resolves uploaded override, then seed avatarUrl. */
export function resolveGuestPhoto(
  travellerId: string,
  seedAvatarUrl?: string | null,
): string | null {
  return getGuestPhotoOverride(travellerId) ?? seedAvatarUrl ?? null;
}

export function setGuestPhoto(travellerId: string, dataUrl: string | null) {
  if (dataUrl) window.localStorage.setItem(key(travellerId), dataUrl);
  else window.localStorage.removeItem(key(travellerId));
  window.dispatchEvent(
    new CustomEvent(EVENT, { detail: { travellerId, dataUrl } }),
  );
}

export function subscribeGuestPhotos(cb: () => void): () => void {
  const onCustom = () => cb();
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("hh_guest_photo_v1_")) cb();
  };
  window.addEventListener(EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

const MAX_BYTES = 900_000;

/** Read file → compressed JPEG data URL for demo storage. */
export async function fileToDemoDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose an image file.");
  }
  const bitmap = await createImageBitmap(file);
  const maxSide = 480;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process image.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  let quality = 0.82;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length > MAX_BYTES && quality > 0.4) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  if (dataUrl.length > MAX_BYTES) {
    throw new Error("Photo is too large for demo storage — try a smaller image.");
  }
  return dataUrl;
}
