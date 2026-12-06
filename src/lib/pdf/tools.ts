import {PDFDocument} from 'pdf-lib';

export type ImageInput = {bytes: Uint8Array; type: 'png' | 'jpeg'};

/** Embed image bytes as pages, keeping their aspect ratio without raster re-encoding. */
export async function imagesToPdf(images: ImageInput[]): Promise<Uint8Array> {
  if (!images.length) throw new Error('En az bir görsel seçin.');
  const document = await PDFDocument.create();
  for (const image of images) {
    const embedded = image.type === 'png' ? await document.embedPng(image.bytes) : await document.embedJpg(image.bytes);
    // PDF page dimensions cannot exceed 14,400 points.
    const scale = Math.min(1, 14400 / embedded.width, 14400 / embedded.height);
    const width = embedded.width * scale;
    const height = embedded.height * scale;
    const page = document.addPage([width, height]);
    page.drawImage(embedded, {x: 0, y: 0, width, height});
  }
  return document.save();
}

export async function blankPdf(): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  document.addPage([595.28, 841.89]);
  return document.save();
}

/** Re-serialize the PDF without downsampling; callers must compare sizes. */
export async function rewritePdf(bytes: Uint8Array): Promise<Uint8Array> {
  const document = await PDFDocument.load(bytes, {updateMetadata: false});
  return document.save({useObjectStreams: true, updateFieldAppearances: false});
}
/** Restrict the canvas size while preserving the page aspect ratio. */
export function exportScale(width:number,height:number,requested:number):number {
  if (![width,height,requested].every(Number.isFinite) || width<=0 || height<=0 || requested<=0) {
    throw new RangeError('Invalid page dimensions or scale');
  }
  const maxDimension=8192;
  const maxPixels=16000000;
  return Math.min(requested,maxDimension/width,maxDimension/height,Math.sqrt(maxPixels/width/height));
}
