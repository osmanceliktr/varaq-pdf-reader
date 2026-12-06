type Entry = {name:string;data:Uint8Array};
/** Standard ZIP with stored entries, UTF-8 names and CRC-32. */
export function zip(entries:Entry[]):Blob {
 if(entries.length>65535||entries.some(entry=>new TextEncoder().encode(entry.name).length>65535)||entries.reduce((size,entry)=>size+entry.data.length+entry.name.length*8+100,22)>0xffffffff)throw new RangeError('ZIP boyutu desteklenen s?n?r? a??yor. Daha az sayfa se?in.');
 const parts:Uint8Array[]=[];const directory:Uint8Array[]=[];let offset=0;
 const header=(length:number)=>new DataView(new ArrayBuffer(length));
 for(const entry of entries){const name=new TextEncoder().encode(entry.name);let crc=0xffffffff;for(const byte of entry.data){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0;
 const local=header(30);local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(6,0x800,true);local.setUint32(14,crc,true);local.setUint32(18,entry.data.length,true);local.setUint32(22,entry.data.length,true);local.setUint16(26,name.length,true);
 const central=header(46);central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);central.setUint16(6,20,true);central.setUint16(8,0x800,true);central.setUint32(16,crc,true);central.setUint32(20,entry.data.length,true);central.setUint32(24,entry.data.length,true);central.setUint16(28,name.length,true);central.setUint32(42,offset,true);
 parts.push(new Uint8Array(local.buffer),name,entry.data);directory.push(new Uint8Array(central.buffer),name);offset+=30+name.length+entry.data.length;
 }
 const size=directory.reduce((sum,p)=>sum+p.length,0);const end=header(22);end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);end.setUint32(12,size,true);end.setUint32(16,offset,true);
 return new Blob([...parts,...directory,new Uint8Array(end.buffer)].map(part=>new Uint8Array(part)),{type:'application/zip'});
}
export async function downloadBlob(blob:Blob,name:string):Promise<boolean>{if(window.desktop)return window.desktop.saveFile(name,new Uint8Array(await blob.arrayBuffer()));const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);return true}
