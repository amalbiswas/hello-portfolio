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

/** A slightly smaller, tilted copy. Reading a photo both ways shows where a reading can't be trusted. */
export async function tilted(source: string): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * 0.9);
  canvas.height = Math.round(image.naturalHeight * 0.9);
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.translate(canvas.width / 2, canvas.height / 2);
  pen.rotate(Math.PI / 90);
  // Shrunk a little more, so the tilt doesn't cut off the corners.
  pen.drawImage(image, -canvas.width * 0.47, -canvas.height * 0.47, canvas.width * 0.94, canvas.height * 0.94);
  return canvas.toDataURL("image/jpeg", 0.7);
}
