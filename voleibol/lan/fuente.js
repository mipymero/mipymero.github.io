/* Códigos QR de la partida sin internet: pintar el propio y leer el del otro teléfono.
   Sale a ../qr.js con: esbuild fuente.js --bundle --minify --format=esm --target=es2021 (necesita jsqr 1.4.0 y qrcode-generator 2.0.4) */
import jsQR from'jsqr';import qrcode from'qrcode-generator';
export function pinta(c,t,lado=640){const q=qrcode(0,'L');q.addData(t,'Byte');q.make();const n=q.getModuleCount(),k=Math.floor(lado/(n+8)),L=k*(n+8),g=(c.width=c.height=L,c.getContext('2d'));
  g.fillStyle='#fff';g.fillRect(0,0,L,L);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+4)*k,(y+4)*k,k,k)}
let det;const nativo=async()=>{if(det!==undefined)return det;try{det=window.BarcodeDetector&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code')?new BarcodeDetector({formats:['qr_code']}):null}catch{det=null}return det};
const lz=document.createElement('canvas'),g=lz.getContext('2d',{willReadFrequently:true});
export async function lee(v){const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return'';
  const d=await nativo();if(d)try{const r=await d.detect(v);if(r[0])return r[0].rawValue}catch{det=null}
  const k=Math.min(1,720/Math.max(w,h));lz.width=w*k|0;lz.height=h*k|0;g.drawImage(v,0,0,lz.width,lz.height);const i=g.getImageData(0,0,lz.width,lz.height),r=jsQR(i.data,i.width,i.height,{inversionAttempts:'dontInvert'});return r?r.data:''}
