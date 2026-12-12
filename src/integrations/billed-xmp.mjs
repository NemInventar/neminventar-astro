// Maskinlæsbar AI-mærkning af billeder (12-12-2026).
//
// Google Merchant Center kræver, at AI-genererede billeder bærer IPTC DigitalSourceType = trainedAlgorithmicMedia, og at
// mærket ikke fjernes. Her lægges XMP-pakken (Iptc4xmpExt:DigitalSourceType) ind i selve billedfilen UDEN at genkode
// billedet (intet kvalitetstab): jpeg (APP1), webp (RIFF-chunk 'XMP ', VP8X sættes om nødvendigt) og png (iTXt).
// Andre formater (svg, gif, avif, video) returneres uændret. Idempotent: en eksisterende XMP-pakke erstattes.
//
// Bruges kun på AI-renders (billederne, der får "AI"-mærket på siden) — aldrig på rigtige fotos.
import { crc32 } from 'node:zlib';

export const AI_KILDE_TYPE = 'http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia';

export const AI_XMP = '<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>\n' +
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
  '<rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-12/" ' +
  `Iptc4xmpExt:DigitalSourceType="${AI_KILDE_TYPE}"/></rdf:RDF></x:xmpmeta>\n<?xpacket end="w"?>`;

const JPEG_XMP_NS = Buffer.from('http://ns.adobe.com/xap/1.0/\0', 'latin1');
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function jpeg(buf, xmp) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const ud = [buf.subarray(0, 2)];
  let i = 2, indsat = false;
  const xmpSeg = Buffer.concat([Buffer.from([0xff, 0xe1]), Buffer.alloc(2), JPEG_XMP_NS, xmp]);
  xmpSeg.writeUInt16BE(xmpSeg.length - 2, 2);
  if (xmpSeg.length - 2 > 0xffff) throw new Error('XMP for stor til et jpeg-segment');
  while (i + 4 <= buf.length && buf[i] === 0xff) {
    const m = buf[i + 1];
    if (m === 0xda || m === 0xd9) break; // start of scan / end of image
    const len = buf.readUInt16BE(i + 2);
    const seg = buf.subarray(i, i + 2 + len);
    const erXmp = m === 0xe1 && seg.subarray(4, 4 + JPEG_XMP_NS.length).equals(JPEG_XMP_NS);
    const erExif = m === 0xe1 && seg.subarray(4, 10).toString('latin1') === 'Exif\0\0';
    if (!indsat && !(m === 0xe0 || erExif || erXmp)) { ud.push(xmpSeg); indsat = true; } // efter JFIF og Exif, før resten
    if (!erXmp) ud.push(seg);
    i += 2 + len;
  }
  if (!indsat) ud.push(xmpSeg);
  ud.push(buf.subarray(i));
  return Buffer.concat(ud);
}

function webpChunks(buf) {
  const ch = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const id = buf.toString('latin1', i, i + 4), len = buf.readUInt32LE(i + 4);
    ch.push({ id, data: buf.subarray(i + 8, i + 8 + len) });
    i += 8 + len + (len & 1);
  }
  return ch;
}

function webp(buf, xmp) {
  if (buf.length < 20 || buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WEBP') return buf;
  const ch = webpChunks(buf).filter((c) => c.id !== 'XMP ');
  if (ch[0].id === 'VP8X') {
    const d = Buffer.from(ch[0].data);
    d[0] |= 0x04;
    ch[0] = { id: 'VP8X', data: d };
  } else {
    let w, h, alfa = false;
    const d = ch[0].data;
    if (ch[0].id === 'VP8 ') { w = d.readUInt16LE(6) & 0x3fff; h = d.readUInt16LE(8) & 0x3fff; }
    else if (ch[0].id === 'VP8L') { const v = d.readUInt32LE(1); w = (v & 0x3fff) + 1; h = ((v >>> 14) & 0x3fff) + 1; alfa = Boolean((v >>> 28) & 1); }
    else return buf;
    const x = Buffer.alloc(10);
    x[0] = 0x04 | (alfa ? 0x10 : 0);
    x.writeUIntLE(w - 1, 4, 3);
    x.writeUIntLE(h - 1, 7, 3);
    ch.unshift({ id: 'VP8X', data: x });
  }
  ch.push({ id: 'XMP ', data: xmp });
  const dele = ch.map((c) => {
    const kop = Buffer.alloc(8);
    kop.write(c.id, 0, 'latin1');
    kop.writeUInt32LE(c.data.length, 4);
    return Buffer.concat([kop, c.data, c.data.length & 1 ? Buffer.alloc(1) : Buffer.alloc(0)]);
  });
  const krop = Buffer.concat(dele);
  const kop = Buffer.alloc(12);
  kop.write('RIFF', 0, 'latin1');
  kop.writeUInt32LE(4 + krop.length, 4);
  kop.write('WEBP', 8, 'latin1');
  return Buffer.concat([kop, krop]);
}

function png(buf, xmp) {
  if (!buf.subarray(0, 8).equals(PNG_SIG)) return buf;
  const nyt = Buffer.concat([Buffer.from('XML:com.adobe.xmp\0\0\0\0\0', 'latin1'), xmp]); // nøgleord, 0, komprimering 0, metode 0, sprog "", oversat nøgleord ""
  const kop = Buffer.alloc(8);
  kop.writeUInt32BE(nyt.length, 0);
  kop.write('iTXt', 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([kop.subarray(4), nyt])) >>> 0, 0);
  const chunk = Buffer.concat([kop, nyt, crc]);
  const ud = [buf.subarray(0, 8)];
  let i = 8, indsat = false;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i), type = buf.toString('latin1', i + 4, i + 8);
    const hel = buf.subarray(i, i + 12 + len);
    const gammel = type === 'iTXt' && hel.toString('latin1', 8, 8 + 18) === 'XML:com.adobe.xmp\0';
    if (!indsat && type === 'IDAT') { ud.push(chunk); indsat = true; }
    if (!gammel) ud.push(hel);
    i += 12 + len;
  }
  return indsat ? Buffer.concat(ud) : buf;
}

/** Lægger IPTC DigitalSourceType = trainedAlgorithmicMedia ind i billedet (jpeg, webp, png). Andet returneres uændret. */
export function maerkAi(buf, type) {
  const xmp = Buffer.from(AI_XMP, 'utf8');
  const t = (type || '').split(';')[0].trim().toLowerCase();
  if (t === 'image/jpeg') return jpeg(buf, xmp);
  if (t === 'image/webp') return webp(buf, xmp);
  if (t === 'image/png') return png(buf, xmp);
  return buf;
}

/** Læser DigitalSourceType tilbage direkte fra filens bytes (uden billedbibliotek): URL'en eller null. */
export function laesKildeType(buf) {
  const tekst = buf.toString('latin1');
  const m = tekst.match(/DigitalSourceType(?:=|>)\s*"?(https?:\/\/cv\.iptc\.org\/newscodes\/digitalsourcetype\/[A-Za-z]+)/);
  return m ? m[1] : null;
}
