/** Makes a photo small enough to send on a weak signal, and still readable. `longest` is in characters. */
export async function shrink(source: string, longest: number): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  for (const [size, quality] of [[1000, 0.7], [1000, 0.45], [800, 0.4], [600, 0.35], [400, 0.35]]) {
    const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL("image/jpeg", quality);
    if (photo.length <= longest) return photo;
  }
  throw new Error("The photo stayed too large");
}
