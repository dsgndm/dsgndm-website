/* Liquid glass: lens distortion + chromatic aberration (Chrome/Edge via SVG backdrop filter), blur fallback elsewhere,
   and text colour that adapts smoothly to whatever is behind each glass element. */
(function(){
"use strict";
var SEL=".hdr .logo,.hdr .nav,.hdr .hr,.hdr .menu-b,.qband .fig-nm,.ct-hero .fig-nm";
var els=[].slice.call(document.querySelectorAll(SEL));if(!els.length)return;
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
var NS="http://www.w3.org/2000/svg",defs=document.createElementNS(NS,"svg"),n=0,BEZEL=20,MAXPX=11,AB=.25;
defs.setAttribute("width","0");defs.setAttribute("height","0");defs.setAttribute("aria-hidden","true");defs.style.position="absolute";document.body.appendChild(defs);
var lens=window.CSS&&CSS.supports&&CSS.supports("backdrop-filter","url(#a)");

function map(w,h){
  var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d"),im=x.createImageData(w,h),d=im.data,r=Math.min(h/2,w/2),hx=w/2,hy=h/2,bw=Math.min(BEZEL,h/2);
  for(var j=0;j<h;j++)for(var i=0;i<w;i++){
    var px=i+.5-hx,py=j+.5-hy,qx=Math.abs(px)-(hx-r),qy=Math.abs(py)-(hy-r),nx,ny,sd=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r;
    if(qx>0&&qy>0){var l=Math.hypot(qx,qy)||1;nx=Math.sign(px)*qx/l;ny=Math.sign(py)*qy/l}else if(qx>qy){nx=Math.sign(px);ny=0}else{nx=0;ny=Math.sign(py)}
    var dd=-sd,m=0;if(dd>=0&&dd<bw)m=Math.pow(1-dd/bw,2.2);
    var k=(j*w+i)*4;d[k]=128-nx*m*127;d[k+1]=128-ny*m*127;d[k+2]=128;d[k+3]=255;
  }
  x.putImageData(im,0,0);return c.toDataURL();
}
function build(el){
  var w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);if(!w||!h||w===el._w&&h===el._h)return;el._w=w;el._h=h;
  var id=el.dataset.lid||(el.dataset.lid="lg"+(++n)),old=document.getElementById(id);if(old)old.remove();
  var S=MAXPX*2,f=document.createElementNS(NS,"filter");f.id=id;f.setAttribute("x","0");f.setAttribute("y","0");f.setAttribute("width","100%");f.setAttribute("height","100%");f.setAttribute("color-interpolation-filters","sRGB");
  var ch=[["r",1+AB,"1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],["g",1,"0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],["b",1-AB,"0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"]];
  var s='<feImage href="'+map(w,h)+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="none" result="m"/>';
  ch.forEach(function(c){s+='<feDisplacementMap in="SourceGraphic" in2="m" scale="'+S*c[1]+'" xChannelSelector="R" yChannelSelector="G" result="d'+c[0]+'"/><feColorMatrix in="d'+c[0]+'" type="matrix" values="'+c[2]+'" result="'+c[0]+'"/>'});
  s+='<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>';
  f.innerHTML=s;defs.appendChild(f);
  var bl=el.closest(".hdr")?"blur(12px)":"blur(.6px)";
  el.style.webkitBackdropFilter=el.style.backdropFilter="url(#"+id+") "+bl+" saturate(1.5) brightness(1.06)";
}
if(lens){
  var ro=window.ResizeObserver?new ResizeObserver(function(es){es.forEach(function(e){build(e.target)})}):null;
  els.forEach(function(e){build(e);if(ro)ro.observe(e)});
  addEventListener("load",function(){els.forEach(build)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){els.forEach(build)});
}

/* ---- what is behind? composite backgrounds/images under a few points of the element ---- */
var tc=document.createElement("canvas");tc.width=tc.height=1;var tx=tc.getContext("2d",{willReadFrequently:true});
function lin(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}
function ss(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
function parse(c){var m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);return[p[0],p[1],p[2],p.length>3?p[3]:1]}
function imgPx(im,x,y){
  if(!im.naturalWidth)return null;var r=im.getBoundingClientRect(),cs=getComputedStyle(im),sx,sy;
  if(cs.objectFit==="cover"){var s=Math.max(r.width/im.naturalWidth,r.height/im.naturalHeight);sx=(x-r.left+(im.naturalWidth*s-r.width)/2)/s;sy=(y-r.top+(im.naturalHeight*s-r.height)/2)/s}
  else{sx=(x-r.left)*im.naturalWidth/r.width;sy=(y-r.top)*im.naturalHeight/r.height}
  sx=Math.max(0,Math.min(im.naturalWidth-1,sx|0));sy=Math.max(0,Math.min(im.naturalHeight-1,sy|0));
  try{tx.drawImage(im,sx,sy,1,1,0,0,1,1);var d=tx.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],1]}catch(e){return null}
}
function pointLum(el,x,y){
  var list=document.elementsFromPoint(x,y),R=0,G=0,B=0,T=1;
  for(var i=0;i<list.length&&T>.03;i++){
    var e=list[i];if(el.contains(e))continue;var c=null;
    if(e.tagName==="IMG")c=imgPx(e,x,y);
    else{var cs=getComputedStyle(e);if(cs.opacity==="0"||cs.visibility==="hidden")continue;c=parse(cs.backgroundColor);if(!c||!c[3])continue}
    var a=c[3];R+=T*a*c[0];G+=T*a*c[1];B+=T*a*c[2];T*=1-a;
  }
  if(T>.03){R+=T*255;G+=T*255;B+=T*255}
  return .2126*lin(R)+.7152*lin(G)+.0722*lin(B);
}
function sample(el){
  var r=el.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight)return;
  var L=0,k=0;[.2,.5,.8].forEach(function(fx){[.3,.7].forEach(function(fy){L+=pointLum(el,r.left+r.width*fx,r.top+r.height*fy);k++})});
  el._g=ss(.25,.37,L/k*.9+.05); /* 0 = white text, 1 = dark text */
  if(el._t==null||reduce)el._t=el._g;
}
function paint(el){
  var g=el._g;if(g==null)return;var t=el._t==null?g:el._t;t+=(g-t)*.09;if(Math.abs(g-t)<.002)t=g;if(t===el._t&&el._p)return;el._t=t;el._p=1;
  var s=Math.round(t*255);el.style.setProperty("--tt",t.toFixed(3));
  el.style.setProperty("--gt","rgb("+Math.round(255-241*t)+","+Math.round(255-239*t)+","+Math.round(255-223*t)+")");
  el.style.setProperty("--gs","0 1px 7px rgba("+s+","+s+","+s+","+(.35+t*.15).toFixed(2)+")");
}
var tick=0;
function loop(){
  if(!document.hidden){if(!(tick++%6))els.forEach(sample);els.forEach(paint)}
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
