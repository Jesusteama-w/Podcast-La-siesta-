/* La Santa Siesta: piezas de marca en SVG, compartidas por el manual y los gráficos del vivo.
   Editá INTEGRANTES y PROXIMO_VIVO acá y se actualiza todo. */
(function(){
const C={plum:'#3B0A33',pink:'#FF2D8A',lime:'#B5D334',cream:'#FFF6E6',blue:'#4A7BE0'};
const F={disp:"'Lilita One','Arial Black',sans-serif",scr:"'Shrikhand','Arial Black',cursive",txt:"'Outfit',system-ui,sans-serif"};

const INTEGRANTES=[
  {id:'elias',corto:'Elías',nombre:'Elías Martínez',completo:'Elías Isaac Martínez de los Santos',rol:'Moderación · Dirección creativa · Técnica',color:'#FF2D8A'},
  {id:'flor',corto:'Flor',nombre:'Flor Ludueña',completo:'Florencia Ailén Ludueña',rol:'Producción · Dirección creativa · Humor',color:'#B5D334'},
  {id:'tiago',corto:'Tiago',nombre:'Tiago Romero',completo:'Tiago Romero Vesco',rol:'Panel · Técnica · Humor',color:'#4A7BE0'},
  {id:'mel',corto:'Mel',nombre:'Mel Peralta',completo:'Melanie Estefanía Peralta',rol:'Panel · Humor',color:'#FF8A2A'},
  {id:'cande',corto:'Cande',nombre:'Cande Zapellas',completo:'Candela Zapellas',rol:'Panel',color:'#A98BFF'},
  {id:'anto',corto:'Anto',nombre:'Anto Marto',completo:'Antonella Luz Marto',rol:'Panel',color:'#FFD23F'}
];
const PROXIMO_VIVO='Viernes 18 h';

/* Texto sticker: borde troquelado + contorno + relleno */
function st(s,o){
  const {x,y,size,font=F.disp,fill=C.cream,line=C.plum,edge=C.cream,rot=0,anchor='middle'}=o;
  const lw=o.lw??size*0.15, ew=o.ew??size*0.34;
  const b=`x="${x}" y="${y}" font-family="${font}" font-size="${size}" text-anchor="${anchor}" stroke-linejoin="round" transform="rotate(${rot} ${x} ${y})"`;
  return (edge?`<text ${b} fill="${edge}" stroke="${edge}" stroke-width="${ew}">${s}</text>`:'')+
    `<text ${b} fill="${fill}" stroke="${line}" stroke-width="${lw}" paint-order="stroke">${s}</text>`;
}
function micShape(stroke,w,fill,line){
  return `<g stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-18" y="-52" width="36" height="64" rx="18" fill="${fill}"/>
    <path d="M-30 -8 Q-30 28 0 28 Q30 28 30 -8" fill="none"/>
    <path d="M0 28 V48 M-20 50 H20" fill="none"/></g>`+
   (line?`<g stroke="${line}" stroke-width="4.5" stroke-linecap="round"><path d="M-9 -36H9M-9 -25H9M-9 -14H9"/></g>`:'');
}
function mic(x,y,s=1,o={}){
  const {fill=C.cream,line=C.plum,edge=C.cream}=o;
  return `<g transform="translate(${x} ${y}) scale(${s})">${edge?micShape(edge,26,edge):''}${micShape(line,8,fill,line)}</g>`;
}
function cross(x,y,s=1,o={}){
  const {fill=C.lime,line=C.plum,edge=C.cream,rot=8}=o;
  const d='M-8 -34h16v16h15v15h-15v37h-16v-37h-15v-15h15z';
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke-linejoin="round">${edge?`<path d="${d}" fill="${edge}" stroke="${edge}" stroke-width="20"/>`:''}<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="6"/></g>`;
}
function zzz(x,y,s=1,o={}){
  const {fill=C.lime,line=C.plum,edge=C.cream}=o;
  return `<g transform="translate(${x} ${y}) scale(${s})" class="zzz">`+
    st('z',{x:0,y:0,size:34,fill,line,edge,rot:-10})+st('z',{x:26,y:-24,size:44,fill,line,edge,rot:-10})+st('z',{x:58,y:-56,size:56,fill,line,edge,rot:-10})+'</g>';
}
function swoosh(d,o={}){
  const {fill=C.lime,line=C.plum,edge=C.cream}=o;
  return `<g fill="none" stroke-linecap="round" class="swoosh">${edge?`<path d="${d}" stroke="${edge}" stroke-width="46"/>`:''}<path d="${d}" stroke="${line}" stroke-width="30"/><path d="${d}" stroke="${fill}" stroke-width="14" pathLength="1"/></g>`;
}

/* Logo principal (sticker apilado) */
function logo(o={}){
  const t=o.theme||'color'; // color | mono-crema | mono-ciruela
  let a=C.cream,b=C.pink,g=C.lime,l=C.plum,e=C.cream;
  if(t==='mono-crema'){a=b=g=C.cream;l=C.plum;e=null;}
  if(t==='mono-ciruela'){a=b=g=C.plum;l=C.cream;e=null;}
  return `<svg viewBox="0 0 760 440" role="img" aria-label="La Santa Siesta" class="lss-logo">
   <g class="p-sw">${swoosh('M170 392 Q380 362 600 378',{fill:g,line:l,edge:e})}</g>
   <g class="p-cr">${cross(120,96,1.25,{fill:g,line:l,edge:e})}</g>
   <g class="p-la">${st('La Santa',{x:370,y:196,size:136,fill:a,line:l,edge:e,rot:-5})}</g>
   <g class="p-si">${st('Siesta',{x:382,y:342,size:120,font:F.scr,fill:b,line:l,edge:e,rot:-5})}</g>
   <g class="p-mic">${mic(672,128,1.25,{fill:a,line:l,edge:e})}</g>
   <g class="p-z">${zzz(672,300,0.85,{fill:g,line:l,edge:e})}</g>
  </svg>`;
}
/* Submarca: SS en círculo */
function submarca(o={}){
  const bg=o.bg||C.plum;
  return `<svg viewBox="0 0 300 300" role="img" aria-label="La Santa Siesta, submarca">
   <circle cx="150" cy="150" r="140" fill="${bg}"/>
   ${st('S',{x:112,y:200,size:150,fill:C.cream,line:C.plum,edge:null,rot:-6})}
   ${st('s',{x:190,y:212,size:130,font:F.scr,fill:C.pink,line:C.plum,edge:null,lw:16,rot:-6})}
   ${zzz(200,96,0.8,{edge:null,line:C.plum})}
  </svg>`;
}
/* Sello circular */
function sello(){
  return `<svg viewBox="0 0 320 320" role="img" aria-label="Sello La Santa Siesta Podcast">
   <defs><path id="arc-top" d="M50 160 A110 110 0 0 1 270 160"/><path id="arc-bot" d="M42 160 A118 118 0 0 0 278 160"/></defs>
   <circle cx="160" cy="160" r="154" fill="${C.plum}"/>
   <circle cx="160" cy="160" r="142" fill="none" stroke="${C.lime}" stroke-width="4"/>
   <circle cx="160" cy="160" r="84" fill="none" stroke="${C.cream}" stroke-width="3" stroke-dasharray="7 7"/>
   <text font-family="${F.disp}" font-size="38" fill="${C.cream}" letter-spacing="2"><textPath href="#arc-top" startOffset="50%" text-anchor="middle">LA SANTA SIESTA</textPath></text>
   <text font-family="${F.txt}" font-weight="800" font-size="22" fill="${C.lime}" letter-spacing="6"><textPath href="#arc-bot" startOffset="50%" text-anchor="middle" dominant-baseline="hanging">PODCAST · EN VIVO</textPath></text>
   ${mic(160,166,1.05,{fill:C.pink,line:C.plum,edge:C.cream})}
   <path d="M60 160 l6 -6 6 6 -6 6z M248 160 l6 -6 6 6 -6 6z" fill="${C.pink}"/>
  </svg>`;
}
/* Almohada: sticker horizontal */
function almohada(){
  const d='M48 62 Q26 18 92 32 Q360 6 628 32 Q694 18 672 62 Q700 180 672 298 Q694 342 628 328 Q360 354 92 328 Q26 342 48 298 Q20 180 48 62Z';
  return `<svg viewBox="0 0 720 360" role="img" aria-label="La Santa Siesta, versión almohada">
   <path d="${d}" fill="${C.cream}" stroke="${C.cream}" stroke-width="28" stroke-linejoin="round"/>
   <path d="${d}" fill="${C.plum}" stroke="${C.plum}" stroke-width="8" stroke-linejoin="round"/>
   <path d="M110 70 Q360 52 610 70" fill="none" stroke="${C.pink}" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/>
   <path d="M110 292 Q360 310 610 292" fill="none" stroke="${C.pink}" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/>
   ${st('La Santa',{x:330,y:170,size:96,fill:C.cream,line:C.plum,edge:null,lw:0,rot:-4})}
   ${st('Siesta',{x:350,y:266,size:92,font:F.scr,fill:C.lime,line:C.plum,edge:null,lw:0,rot:-4})}
   ${zzz(570,150,0.75,{edge:null,fill:C.pink,line:C.plum})}
  </svg>`;
}
/* Ficha de integrante (HTML): círculo con inicial en su color + nombre */
function ficha(m,o={}){
  const n=o.nombre===false?'':`<span class="f-n">${m.corto}</span>`;
  return `<span class="ficha" style="--c:${m.color}"><span class="f-c">${m.corto[0]}</span>${n}</span>`;
}
const fichaCSS=`.ficha{display:inline-flex;flex-direction:column;align-items:center;gap:10px}
.f-c{width:var(--fs,120px);height:var(--fs,120px);border-radius:50%;background:var(--c);color:#3B0A33;display:grid;place-items:center;font:calc(var(--fs,120px)*.56)/1 'Lilita One',sans-serif;border:calc(var(--fs,120px)*.06) solid #3B0A33;box-shadow:0 0 0 calc(var(--fs,120px)*.06) #FFF6E6}
.f-n{font:800 calc(var(--fs,120px)*.3)/1 'Outfit',sans-serif;color:#FFF6E6}`;
window.LSS={C,F,INTEGRANTES,PROXIMO_VIVO,ficha,fichaCSS,st,mic,cross,zzz,swoosh,logo,submarca,sello,almohada};
{const z=document.createElement('style');z.textContent=fichaCSS;document.head.appendChild(z);}
document.querySelectorAll('[data-lss]').forEach(el=>{const f=window.LSS[el.dataset.lss];if(f)el.innerHTML=f({theme:el.dataset.theme,bg:el.dataset.bg});});
})();
