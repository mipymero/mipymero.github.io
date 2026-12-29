import*as T from'three';
export function crea(K,{L,W}){
  K.ambiente('#dfeeff','#b98a5a');K.sol(-6,-5,16);K.cielo('#0c2430','#1b4a55');
  K.piso(-15,15,-10,10,'#2d7f84');K.piso(-L,L,-W,W,'#e58a5a',.006);K.lineas(L,W,'#ffffff',true);
  const p=[];for(let f=0;f<5;f++)for(let i=0;i<30;i++)p.push([14+f*1.2,(i-15)*.8,f*.6,Math.PI]);const pu=K.publico(p);
  return{tick(t,dt,info){pu.tick(t,info.fiesta)}}}
