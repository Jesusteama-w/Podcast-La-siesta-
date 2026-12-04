/* Escala el escenario 1920×1080 a la ventana (OBS o vista previa). ?demo=1 muestra botón de repetir y fondo. */
(function(){
const s=document.querySelector('.stage');const q=new URLSearchParams(location.search);
function fit(){const k=Math.min(innerWidth/1920,innerHeight/1080);s.style.transform=`translate(-50%,-50%) scale(${k})`;}
addEventListener('resize',fit);fit();
if(q.has('demo'))document.body.classList.add('demo','fondo');
window.LSSq=q;
const r=document.querySelector('.replay');
if(r)r.addEventListener('click',()=>location.reload());
})();
