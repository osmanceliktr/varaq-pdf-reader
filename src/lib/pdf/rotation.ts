import { degrees, type PDFDocument } from 'pdf-lib';

/** Rotate selected pages relative to their current orientation. */
export function rotatePages(document:PDFDocument,indices:number[],angle:90|-90|180):void {
  if (!indices.length || indices.some(index=>!Number.isInteger(index)||index<0||index>=document.getPageCount())) throw new RangeError('Invalid page selection');
  for(const index of new Set(indices)) {
    const page=document.getPage(index);
    page.setRotation(degrees((page.getRotation().angle+angle+360)%360));
  }
}
