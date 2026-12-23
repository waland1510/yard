export type SaveOutcome = 'shared' | 'saved' | 'cancelled';

/** Hands a picture to the phone's share sheet, or downloads it where there isn't one. */
export async function savePicture(blob: Blob, fileName: string, message: ShareData): Promise<SaveOutcome> {
  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], ...message });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return 'saved';
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** An SVG turned into a picture can't fetch anything, so the faces in it have to travel inside. */
async function packFaces(svg: SVGSVGElement): Promise<void> {
  await Promise.all(
    [...svg.querySelectorAll('image')].map(async (image) => {
      const response = await fetch(image.getAttribute('href') ?? '');
      if (response.ok) image.setAttribute('href', await dataUrl(await response.blob()));
      else image.remove();
    })
  );
}

export async function photograph(drawing: SVGSVGElement, width: number, height: number): Promise<Blob | null> {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  await packFaces(copy);
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await picture.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(picture, 0, 0, width, height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
