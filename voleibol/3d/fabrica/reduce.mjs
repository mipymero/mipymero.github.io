// node reduce.mjs entrada.bin salida.bin objetivo   (posiciones float32 + índices; ver fabrica.py)
import{readFileSync,writeFileSync}from'fs';import{createRequire}from'module';const{MeshoptSimplifier:S}=await import(createRequire(process.env.MESHOPT+'/x.js').resolve('meshoptimizer'));
await S.ready;const[,,a,b,ob]=process.argv,q=readFileSync(a),B=q.buffer.slice(q.byteOffset,q.byteOffset+q.length),n=new Uint32Array(B,0,2),P=new Float32Array(B,8,n[0]*3),I=new Uint32Array(B,8+n[0]*12,n[1]*3);
const[r,e]=S.simplify(I,P,3,ob*3,1,['Prune']);console.log('triángulos',r.length/3,'error',e);writeFileSync(b,Buffer.from(r.buffer,r.byteOffset,r.byteLength));
