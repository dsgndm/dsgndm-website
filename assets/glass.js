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
  var bl=el.closest(".hdr")?(innerWidth<=900?"blur(8px)":"blur(4px)"):"blur(4px)";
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

/* ===== Case pages v2: chapter dock, impact cursors, next-case marquee ===== */
(function(){
  if(!/theme-/.test(document.body.className)||/page-service|page-legal/.test(document.body.className)) return;
  var es=document.documentElement.lang==='es',reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
  // next case marquee
  var nt=document.querySelector('.case-next .next-title');
  if(nt){var w=nt.textContent.trim(),q=document.createElement('div');q.className='nmq';q.setAttribute('aria-hidden','true');for(var k=0;k<8;k++){var s=document.createElement('span');s.textContent=w;q.appendChild(s)}nt.parentNode.insertBefore(q,nt);nt.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)'}
  // chapter dock
  var heads=$$('.case-section .eyebrow').filter(function(e){return !e.closest('.case-hero')});
  var secs=[];heads.forEach(function(h){var s=h.closest('section');if(s&&secs.indexOf(s)<0){secs.push(s);s._lbl=h.textContent.trim()}});
  if(secs.length>=3){
    var d=document.createElement('nav');d.className='cdock';d.setAttribute('aria-label',es?'Capítulos':'Chapters');
    d.innerHTML='<div class="list"></div><button type="button" aria-expanded="false"><svg class="ring" viewBox="0 0 24 24" aria-hidden="true"><circle class="t" cx="12" cy="12" r="10"/><circle class="p" cx="12" cy="12" r="10"/></svg><span class="nm"></span><span class="pct">0%</span><svg class="up" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>';
    var place=function(){var h=document.querySelector('.hdr'),nv=h&&h.querySelector('.nav'),hr=h&&h.querySelector('.hr');
      var fits=false;
      if(nv&&hr&&innerWidth>=1100){var nr=nv.getBoundingClientRect(),hb=h.getBoundingClientRect(),cx=(hb.left+hb.right)/2,dw=d.classList.contains('inhdr')?d.offsetWidth:194,lg=h.querySelector('.logo').getBoundingClientRect().right,hl=hr.getBoundingClientRect().left;fits=cx+(nr.width+dw+8)/2<=hl-8&&cx-(nr.width+dw+8)/2>=lg+8}
      if(fits){if(d.parentNode!==h)h.insertBefore(d,nv.nextSibling);d.classList.add('inhdr');d.style.setProperty('--nw',nv.offsetWidth+'px');h.style.setProperty('--dw',d.offsetWidth+'px')}
      else{if(d.parentNode!==document.body)document.body.appendChild(d);d.classList.remove('inhdr');d.style.removeProperty('--nw');if(h)h.style.removeProperty('--dw')}};
    d.classList.remove('inhdr');document.body.appendChild(d);place();setTimeout(place,400);addEventListener('resize',place);
    var list=d.querySelector('.list'),btn=d.querySelector('button'),nm=d.querySelector('.nm'),pc=d.querySelector('.pct'),rp=d.querySelector('.ring .p'),links=[];
    secs.forEach(function(s){var a=document.createElement('a');a.href='#';a.textContent=s._lbl;a.addEventListener('click',function(e){e.preventDefault();s.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});d.classList.remove('open');btn.setAttribute('aria-expanded','false')});list.appendChild(a);links.push(a)});
    btn.addEventListener('click',function(){var o=d.classList.toggle('open');btn.setAttribute('aria-expanded',o)});
    document.addEventListener('click',function(e){if(!e.target.closest('.cdock')){d.classList.remove('open');btn.setAttribute('aria-expanded','false')}});
    var firstTop=function(){return secs[0].getBoundingClientRect().top};
    var tick=false;function upd(){tick=false;var H=innerHeight,cur=-1;secs.forEach(function(s,i){if(s.getBoundingClientRect().top<H*.5)cur=i});
      nm.textContent=cur<0?(es?'Intro':'Intro'):secs[cur]._lbl;links.forEach(function(a,i){a.classList.toggle('on',i===cur)});
      var ft=document.querySelector('.site-footer,.cbar'),fl=ft?ft.getBoundingClientRect().top:1e9;d.classList.toggle('away',!d.classList.contains('inhdr')&&fl<H-30);var tot=document.documentElement.scrollHeight-H,f=clamp(scrollY/tot,0,1);rp.style.strokeDashoffset=62.8*(1-f);pc.textContent=Math.round(f*100)+'%'}
    addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});addEventListener('resize',upd);upd();
  }
  // impact: cursors that visit the cards
  var rg=document.querySelector('.results-grid');
  if(rg&&!reduce){
    var arrow='<svg viewBox="0 0 18 22" aria-hidden="true"><path d="M2 1.5v15l4-3.6 3 6.5 2.6-1.2-3-6.3 5.4-.4z"/></svg>';
    var mk=function(c,t){var e=document.createElement('div');e.className='gcur';e.setAttribute('aria-hidden','true');e.style.setProperty('--c',c);e.innerHTML=arrow+'<span class="nm">'+t+'</span>';rg.appendChild(e);return e};
    var c1=mk('#00806C',es?'Sistemas':'Systems'),c2=mk('#D42C79',es?'Empatía':'Empathy'),cards=$$('.result-card',rg),vis=false,i=0,tm=0;
    var to=function(c,card,dx,dy){var s=rg.getBoundingClientRect(),r=card.getBoundingClientRect();c.style.transform='translate('+(r.left-s.left+r.width*dx)+'px,'+(r.top-s.top+r.height*dy)+'px)'};
    var step=function(){cards.forEach(function(c){c.classList.remove('hot')});var a=i%cards.length,b=(i+1)%cards.length;to(c1,cards[a],.72,.12);to(c2,cards[b],.5,.78);setTimeout(function(){cards[a].classList.add('hot')},900);setTimeout(function(){cards[b].classList.add('hot')},1500);i++;tm=setTimeout(step,3400)};
    new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!tm)step();if(!vis){clearTimeout(tm);tm=0;cards.forEach(function(c){c.classList.remove('hot')})}},{threshold:.3}).observe(rg);
  }
})();

/* Services dropdown: opens under the Services link on hover or focus, closes on leave, Escape or outside click */
(function(){
  var h=document.querySelector('.hdr'),lk=h&&h.querySelector('.nav-svc'),sm=h&&h.querySelector('.subm');if(!lk||!sm)return;
  var t=0;
  function pos(){var hb=h.getBoundingClientRect(),lb=lk.getBoundingClientRect(),w=sm.offsetWidth||300;var x=lb.left-hb.left+lb.width/2-w/2;x=Math.max(8,Math.min(x,hb.width-w-8));sm.style.left=x+'px'}
  function open(){clearTimeout(t);pos();sm.classList.add('open');lk.setAttribute('aria-expanded','true')}
  function close(d){clearTimeout(t);t=setTimeout(function(){sm.classList.remove('open');lk.setAttribute('aria-expanded','false')},d==null?160:d)}
  [lk,sm].forEach(function(e){e.addEventListener('mouseenter',open);e.addEventListener('mouseleave',function(){close()});e.addEventListener('focusin',open);e.addEventListener('focusout',function(){close(60)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close(0)});
  addEventListener('resize',pos);
})();
