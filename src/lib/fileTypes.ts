/** Chat attachment rules shared by the browser and the server. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** Extension -> served MIME. Anything not listed is rejected (no html/svg/js: they could run scripts). */
export const ALLOWED_FILE_TYPES: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif",
  pdf: "application/pdf", txt: "text/plain", zip: "application/zip", rar: "application/vnd.rar", "7z": "application/x-7z-compressed",
  mcpack: "application/zip", mcaddon: "application/zip", mcworld: "application/zip", mctemplate: "application/zip",
  jar: "application/java-archive", json: "application/json", yml: "text/plain", yaml: "text/plain",
  schem: "application/octet-stream", schematic: "application/octet-stream", litematic: "application/octet-stream",
  mp4: "video/mp4", mp3: "audio/mpeg", ogg: "audio/ogg", psd: "application/octet-stream",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
export const ACCEPT = Object.keys(ALLOWED_FILE_TYPES).map((e) => `.${e}`).join(",");
export const INLINE_IMAGE = /^image\/(png|jpeg|webp|gif)$/;
export const fileExt = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");
export const formatBytes = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
