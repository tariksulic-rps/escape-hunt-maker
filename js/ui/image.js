// Makes a picture small enough to store: longest side in pixels, size in KB. Returns a data: URL (JPEG, without location or other hidden data).
export async function shrink(file, longest, kb) {
  const img = await createImageBitmap(file); let side = longest, q = .82;
  for (;;) {
    const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); const src = c.toDataURL('image/jpeg', q);
    if (src.length < kb * 1365 || side < 300) return src; side *= .8; q = Math.max(.6, q - .05);
  }
}
