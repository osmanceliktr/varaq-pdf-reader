export const MIN_ZOOM=0.1;
export const MAX_ZOOM=3;
export function fitZoom(pageWidth:number,pageHeight:number,areaWidth:number,areaHeight:number,mode:'width'|'page'):number {
  if (![pageWidth,pageHeight,areaWidth,areaHeight].every(Number.isFinite) || Math.min(pageWidth,pageHeight,areaWidth,areaHeight)<=0) throw new RangeError('Invalid dimensions');
  const width=areaWidth/pageWidth;
  return Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,mode==='width'?width:Math.min(width,areaHeight/pageHeight)));
}
export function changeZoom(current:number,delta:number):number {
  return Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,Math.round((current+delta)*100)/100));
}
