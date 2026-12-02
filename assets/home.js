(function(){
"use strict";
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
var root=document.documentElement;
root.classList.add("anim");
var $=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};

/* theme */
function applyTheme(t){root.setAttribute("data-theme",t);try{localStorage.setItem("theme-v2",t)}catch(e){}}
try{var st=localStorage.getItem("theme-v2");if(st)root.setAttribute("data-theme",st)}catch(e){}
$(".thm").forEach(function(b){b.addEventListener("click",function(){
  var cur=root.getAttribute("data-theme")||"light";
  applyTheme(cur==="dark"?"light":"dark");})});

/* header: scrolled state + progress hairline */
var hdr=$(".hdr")[0];
function onScroll(){
  var y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  if(hdr){hdr.classList.toggle("s",y>20)}
}
addEventListener("scroll",onScroll,{passive:true});onScroll();

/* mobile menu */
var mb=$(".menu-b")[0],mm=$(".mm")[0];
if(mb&&mm){mb.addEventListener("click",function(){var o=mm.classList.toggle("open");mb.textContent=o?(document.documentElement.lang==="es"?"Cerrar":"Close"):(document.documentElement.lang==="es"?"Menú":"Menu");mb.setAttribute("aria-expanded",o)});
  $("a",mm).forEach(function(a){a.addEventListener("click",function(){mm.classList.remove("open");mb.textContent=document.documentElement.lang==="es"?"Menú":"Menu"})})}

/* reveal observer */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{threshold:.15,rootMargin:"0px 0px -6% 0px"});
$(".rv,.imgrev").forEach(function(el){io.observe(el)});

/* counters */
var cio=new IntersectionObserver(function(es){es.forEach(function(e){
  if(!e.isIntersecting)return;cio.unobserve(e.target);
  var el=e.target,to=+el.dataset.count,suf=el.dataset.suffix||"",t0=performance.now(),d=1400;
  if(reduce){el.textContent=to+suf;return}
  (function tick(t){var p=Math.min(1,(t-t0)/d),v=1-Math.pow(1-p,3);el.textContent=Math.round(to*v)+suf;if(p<1)requestAnimationFrame(tick)})(t0);
})},{threshold:.6});
$("[data-count]").forEach(function(el){cio.observe(el)});

/* custom cursor label */
var cur=$(".cur")[0];
if(cur&&matchMedia("(hover:hover)").matches){
  var cx=-100,cy=-100,tx=-100,ty=-100,run=false;
  function glide(){var dx=tx-cx,dy=ty-cy;cx+=dx*.18;cy+=dy*.18;cur.style.transform="translate3d("+(cx-38).toFixed(1)+"px,"+(cy-38).toFixed(1)+"px,0)";
    if(Math.abs(dx)+Math.abs(dy)>.4)requestAnimationFrame(glide);else run=false}
  addEventListener("mousemove",function(e){tx=e.clientX;ty=e.clientY;if(!cur.classList.contains("on")){cx=tx;cy=ty}if(!run){run=true;requestAnimationFrame(glide)}},{passive:true});
  $("[data-cur]").forEach(function(el){
    el.addEventListener("mouseenter",function(){cur.textContent=el.dataset.cur;cur.classList.add("on")});
    el.addEventListener("mouseleave",function(){cur.classList.remove("on")});
  });
}

/* stacked project screens */
var items=$(".stk-item");
if(items.length){
  if(!reduce)items.forEach(function(it){
    var ims=$(".stk-img",it),k=0,tm=null;if(ims.length<2)return;
    function next(){
      ims.forEach(function(x){x.classList.remove("was")});
      ims[k].classList.remove("on");ims[k].classList.add("was");
      k=(k+1)%ims.length;ims[k].classList.add("on");
    }
    new IntersectionObserver(function(es){es.forEach(function(e){
      if(e.isIntersecting&&e.intersectionRatio>.6){if(!tm)tm=setInterval(next,4200)}
      else if(tm){clearInterval(tm);tm=null}
    })},{threshold:[0,.6,1]}).observe(it);
  });
  /* fit long titles on one line */
  function fit(){$(".stk-t").forEach(function(t){t.style.fontSize="";var room=t.parentNode.clientWidth;
    if(innerWidth>700&&t.scrollWidth>room)t.style.fontSize=parseFloat(getComputedStyle(t).fontSize)*room/t.scrollWidth*.98+"px"})}
  fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener("resize",fit);
}

/* services: one open at a time */
var EASE="cubic-bezier(.22,.8,.2,1)";
function setOpen(d,open){
  var c=[].slice.call(d.children).filter(function(x){return x.tagName!=="SUMMARY"})[0];
  d._t=open;
  if(!c||reduce){d.open=open;return}
  if(d._a)d._a.cancel();
  var h;
  if(open){d.open=true;h=c.offsetHeight;d._a=c.animate([{height:"0px",opacity:0},{height:h+"px",opacity:1}],{duration:650,easing:EASE})}
  else{h=c.offsetHeight;d._a=c.animate([{height:h+"px",opacity:1},{height:"0px",opacity:0}],{duration:450,easing:EASE});
    d._a.onfinish=function(){if(!d._t)d.open=false}}
}
var ds=$(".svc details");
$("details").forEach(function(d){var s=d.querySelector("summary");if(!s)return;
  s.addEventListener("click",function(e){e.preventDefault();var open=!(d._t!==undefined?d._t:d.open);
    if(ds.indexOf(d)>-1&&open)ds.forEach(function(o){if(o!==d&&(o._t!==undefined?o._t:o.open))setOpen(o,false)});
    setOpen(d,open)})});
/* staggered reveals inside grids */
$(".grid,.tgrid,.hgrid,.stats,.sl,.xl").forEach(function(g){[].slice.call(g.children).forEach(function(c,i){c.style.setProperty("--d",Math.min(i,6)*70+"ms")})});
/* theme change: cross-fade everything instead of snapping */
$(".thm").forEach(function(b){b.addEventListener("click",function(){root.classList.add("theming");clearTimeout(root._t);root._t=setTimeout(function(){root.classList.remove("theming")},700)},true)});

/* work filter */
var fb=$(".filters button");
if(fb.length){
  var cards=$(".grid .card");
  var spans=["w7","w5","w5","w7","w6","w6","w7"];
  function layout(){var v=cards.filter(function(c){return !c.hidden});v.forEach(function(c,i){c.classList.remove("w7","w5","w6")})}
  fb.forEach(function(b){b.addEventListener("click",function(){
    fb.forEach(function(x){x.setAttribute("aria-pressed",x===b)});
    var f=b.dataset.f;
    cards.forEach(function(c){var show=f==="all"||c.dataset.t.split(" ").indexOf(f)>-1;c.hidden=!show;c.classList.remove("fade");if(show){void c.offsetWidth;c.classList.add("fade")}});
    var g=$(".grid.wk")[0];if(g)g.classList.toggle("all",f==="all");layout();var n=$("#n")[0];if(n)n.textContent=cards.filter(function(c){return !c.hidden}).length;
  })});
  layout();addEventListener("resize",layout);
}
/* email / phone: reversed in the source, assembled on click */
$("[data-reveal]:not(form)").forEach(function(el){var done=false;el.addEventListener("click",function(e){
  if(done)return;e.preventDefault();var d=el.dataset.reveal.split("").reverse().join(""),t=el.dataset.revealType,l=el.querySelector(".reveal-text");
  if(l)l.textContent=d;if(t==="mail")el.href="mailto:"+d;if(t==="tel")el.href="tel:"+d.replace(/\s+/g,"");done=true})});
/* contact form: real send via Web3Forms, mailto fallback */
var ES=document.documentElement.lang==="es";
var TXT=ES?{sending:"Enviando…",sent:"Enviado",thanks:"Gracias, tu mensaje está en camino. Te responderé por email en breve.",send:"Enviar mensaje",fallback:"No se pudo enviar directamente: abriendo tu cliente de correo.",visitor:"un visitante",subject:"Contacto desde el portfolio de",replyTo:"Responder a",invalid:"Rellena tu nombre, un email válido y un mensaje."}
:{sending:"Sending…",sent:"Sent",thanks:"Thanks, your message is on its way. I'll reply by email soon.",send:"Send message",fallback:"Could not send directly, so your email client is opening instead.",visitor:"a visitor",subject:"Portfolio contact from",replyTo:"Reply to",invalid:"Please fill in name, a valid email and a message."};
var cf=$("#dmForm")[0];
if(cf)cf.addEventListener("submit",function(e){e.preventDefault();
  var st=$(".fst",cf)[0],btn=$(".wbtn",cf)[0],lab=$(".fl",cf)[0];
  var ok=cf.name.value.trim()&&/\S+@\S+/.test(cf.email.value)&&cf.message.value.trim();
  if(!ok){st.textContent=TXT.invalid;return}
  btn.disabled=true;lab.textContent=TXT.sending;st.textContent="";
  fetch("https://api.web3forms.com/submit",{method:"POST",headers:{Accept:"application/json"},body:new FormData(cf)})
    .then(function(r){return r.json()}).then(function(res){
      if(!res.success)throw new Error(res.message||"fail");
      lab.textContent=TXT.sent;st.textContent=TXT.thanks;cf.reset();
      setTimeout(function(){lab.textContent=TXT.send;btn.disabled=false;st.textContent=""},4000);
    }).catch(function(){
      lab.textContent=TXT.send;btn.disabled=false;st.textContent=TXT.fallback;
      var to=cf.dataset.reveal.split("").reverse().join(""),n=cf.name.value.trim();
      location.href="mailto:"+to+"?subject="+encodeURIComponent(TXT.subject+" "+(n||TXT.visitor))+"&body="+encodeURIComponent(cf.message.value.trim()+"\n\n"+n+"\n"+TXT.replyTo+": "+cf.email.value.trim());
    });
});
document.body.classList.add("pgin");
})();
(function(){
  var l=document.querySelector(".logo");if(!l||l.dataset.split||l.querySelector(".lg"))return;l.dataset.split=1;
  var html="",i=0;
  [].slice.call(l.childNodes).forEach(function(n){
    if(n.nodeType===3){n.textContent.split("").forEach(function(c){html+='<span class="lm"><span class="lc" style="--i:'+(i++)+'">'+c+'</span></span>'})}
    else if(n.nodeType===1){html+='<span class="lm"><i class="lc" style="--i:'+(i++)+'">'+n.textContent+'</i></span>'}
  });
  l.innerHTML=html;
  requestAnimationFrame(function(){l.classList.add("lin")});
})();

/* About quote band: cursors fly in (same eased curve as the hero), drop each word into place, hold, then drag the words to a trash can and loop */
(function(){
  var band=document.querySelector('.qband');if(!band)return;
  var p=band.querySelector('.qb-t');if(!p)return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window))return;
  var es=document.documentElement.lang==='es';
  var full=p.textContent;p.setAttribute('aria-label',full);
  var em=p.querySelector('em'),words=[];
  function wrap(node){Array.from(node.childNodes).forEach(function(n){
    if(n.nodeType===3){var f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(function(t){
      if(!t)return;if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(t));return}
      var s=document.createElement('span');s.className='qw';s.textContent=t;s.setAttribute('aria-hidden','true');f.appendChild(s);
      if(/[A-Za-z0-9\u00C0-\u017F]/.test(t)||!words.length)words.push([s]);else words[words.length-1].push(s)});
      n.parentNode.replaceChild(f,n)}
    else if(n.nodeType===1)wrap(n)})}
  wrap(p);
  band.classList.add('qb-live');
  var layer=document.createElement('div');layer.className='fig-cursors';layer.setAttribute('aria-hidden','true');band.appendChild(layer);
  var trash=document.createElement('div');trash.className='qb-trash';trash.setAttribute('aria-hidden','true');
  trash.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g class="lid"><path d="M4 7h16M9 7V4.5h6V7"/></g><path d="M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';
  layer.appendChild(trash);
  var defs=[['cr',es?'Creatividad':'Creativity'],['de',es?'Detalle':'Detail'],['em',es?'Empatía':'Empathy'],['sy',es?'Sistemas':'Systems']];
  var C=defs.map(function(d){var e=document.createElement('div');e.className='fig-cursor '+d[0];e.innerHTML='<svg viewBox="0 0 18 22"><path d="M2 1.5v15l4-3.6 3 6.5 2.6-1.2-3-6.3 5.4-.4z"/></svg><span class="fig-nm">'+d[1]+'</span>';layer.appendChild(e);e._q=Promise.resolve();e._p=null;return e});
  var wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var rnd=function(a,b){return a+Math.random()*(b-a)};
  var ease=function(k){return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
  var B=function(){return band.getBoundingClientRect()};
  var pt=function(el,fx,fy){var b=B(),r=el.getBoundingClientRect();return{x:r.left-b.left+r.width*fx,y:r.top-b.top+r.height*fy}};
  function run(c,fn){var q=c._q.then(fn);c._q=q.catch(function(){});return q}
  function go(c,to,ms,onf){
    if(!c._p){var b=B();c._p={x:b.width+40,y:rnd(40,b.height-40)};if(Math.random()<.5)c._p.x=-40;c.style.transform='translate('+c._p.x+'px,'+c._p.y+'px)'}
    var from=c._p,dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
    ms=Math.max(560,Math.min((420+d*1.05)*(ms/650),2600));
    var bend=(Math.random()<.5?-1:1)*Math.min(80,d*.22),cx=(from.x+to.x)/2-dy/(d||1)*bend,cy=(from.y+to.y)/2+dx/(d||1)*bend;
    var nx=-dy/(d||1),ny=dx/(d||1),wa=Math.min(4,d*.02),ph=rnd(0,6.28);
    c.style.opacity=1;var t0=performance.now();
    return new Promise(function(res){(function f(now){
      var k=Math.min(1,(now-t0)/ms),e=k<.5?8*k*k*k*k:1-Math.pow(-2*k+2,4)/2,u=1-e,w=Math.sin(k*9+ph)*wa*(1-k)*(k<.08?k/.08:1),
      x=u*u*from.x+2*u*e*cx+e*e*to.x+nx*w,y=u*u*from.y+2*u*e*cy+e*e*to.y+ny*w;
      c.style.transform='translate('+x+'px,'+y+'px)';
      if(onf)onf(x,y,k);
      if(k<1)requestAnimationFrame(f);else{c._p=to;res()}})(t0)})}
  function click(c){return wait(rnd(130,210)).then(function(){c.classList.remove('down');void c.offsetWidth;c.classList.add('down');return wait(120)})}
  function box(g){
    var b=B(),r1=g[0].getBoundingClientRect(),r2=g[g.length-1].getBoundingClientRect();
    var x=Math.min(r1.left,r2.left)-b.left-4,y=Math.min(r1.top,r2.top)-b.top+2,w=Math.max(r1.right,r2.right)-b.left+4-x,h=Math.max(r1.bottom,r2.bottom)-b.top-2-y;
    var e=document.createElement('div');e.className='qb-box';e.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';layer.appendChild(e);return e}
  function place(i){
    var g=words[i],c=C[i%C.length];
    return run(c,async function(){
      var sel=box([g[0]]);
      await go(c,pt(g[0],rnd(.45,.75),rnd(.7,.95)),rnd(520,800));
      sel.classList.add('on');await click(c);
      g.forEach(function(w){w.classList.add('on')});
      await wait(220);sel.classList.remove('on');setTimeout(function(){sel.remove()},350)})}
  function del(i){
    var g=words[i],c=C[i%C.length];
    return run(c,async function(){
      var sel=box(g);
      await go(c,pt(g[0],.5,.8),rnd(450,700));
      sel.classList.add('on');await click(c);
      var s0={x:c._p.x,y:c._p.y},tp=pt(trash,.5,.5);
      g.forEach(function(w){w.style.transition='none'});sel.classList.remove('on');setTimeout(function(){sel.remove()},300);
      await go(c,tp,rnd(550,850),function(x,y,k){
        var s=1-.8*k,dx=x-s0.x,dy=y-s0.y;
        g.forEach(function(w){w.style.transform='translate('+dx+'px,'+dy+'px) scale('+s+')';w.style.opacity=k>.82?String(Math.max(0,1-(k-.82)/.18)):'1'})});
      trash.classList.add('hit');setTimeout(function(){trash.classList.remove('hit')},400);
      g.forEach(function(w){w.classList.remove('on');w.style.transform='';w.style.opacity=''});
      void g[0].offsetWidth;g.forEach(function(w){w.style.transition=''})})}
  var vis=false;
  async function gate(){while(!vis)await wait(300)}
  async function typePhase(){
    var last=null;
    for(var i=0;i<words.length;i++){last=place(i);await wait(rnd(230,330))}
    await last;await wait(150);
    if(em)em.classList.add('qb-sel')}
  async function hold(){
    C.forEach(function(c,k){setTimeout(function(){var b=B();run(c,function(){return go(c,{x:rnd(.06,.94)*b.width,y:rnd(.12,.88)*b.height},rnd(1500,2200))})},k*300)});
    await wait(2200)}
  async function deletePhase(){
    if(em)em.classList.remove('qb-sel');
    trash.classList.add('on');await wait(200);
    var all=[];
    for(var i=0;i<words.length;i++){all.push(del(i));await wait(rnd(170,250))}
    await Promise.all(all);await wait(150);
    trash.classList.remove('on');await wait(500)}
  async function loop(){while(true){await gate();await typePhase();await gate();await hold();await deletePhase()}}
  new IntersectionObserver(function(a){vis=a[0].isIntersecting},{threshold:.4}).observe(band);
  loop();
})();

/* Contact headline: cursors bring a word into "Let's talk about your ___", then drag it to the trash; the next word follows */
(function(){
  var hero=document.querySelector('.ct-hero');if(!hero)return;
  var slot=hero.querySelector('.ct-slot'),h1=hero.querySelector('.ct-h');if(!slot||!h1)return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window))return;
  var es=document.documentElement.lang==='es';
  var ws=Array.from(slot.querySelectorAll('.ct-w'));
  var cl=h1.cloneNode(true);Array.from(cl.querySelectorAll('.ct-w')).forEach(function(w,i){if(i)w.remove()});
  h1.setAttribute('aria-label',cl.textContent.replace(/\s+/g,' ').trim());
  ws.forEach(function(w){w.setAttribute('aria-hidden','true')});
  slot.classList.add('live');
  var band=hero;
  var layer=document.createElement('div');layer.className='fig-cursors';layer.setAttribute('aria-hidden','true');hero.appendChild(layer);
  var trash=document.createElement('div');trash.className='qb-trash';trash.setAttribute('aria-hidden','true');
  trash.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g class="lid"><path d="M4 7h16M9 7V4.5h6V7"/></g><path d="M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';
  layer.appendChild(trash);
  var defs=[['cr',es?'Creatividad':'Creativity'],['de',es?'Detalle':'Detail'],['em',es?'Empatía':'Empathy'],['sy',es?'Sistemas':'Systems']];
  var C=defs.map(function(d){var e=document.createElement('div');e.className='fig-cursor '+d[0];e.innerHTML='<svg viewBox="0 0 18 22"><path d="M2 1.5v15l4-3.6 3 6.5 2.6-1.2-3-6.3 5.4-.4z"/></svg><span class="fig-nm">'+d[1]+'</span>';layer.appendChild(e);e._q=Promise.resolve();e._p=null;return e});
  var wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var rnd=function(a,b){return a+Math.random()*(b-a)};
  var B=function(){return band.getBoundingClientRect()};
  var pt=function(el,fx,fy){var b=B(),r=el.getBoundingClientRect();return{x:r.left-b.left+r.width*fx,y:r.top-b.top+r.height*fy}};
  function run(c,fn){var q=c._q.then(fn);c._q=q.catch(function(){});return q}
  function go(c,to,ms,onf){
    if(!c._p){var b=B();c._p={x:b.width+40,y:rnd(40,b.height-40)};if(Math.random()<.5)c._p.x=-40;c.style.transform='translate('+c._p.x+'px,'+c._p.y+'px)'}
    var from=c._p,dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
    ms=Math.max(420,Math.min((300+d*.8)*(ms/650),2000));
    var bend=(Math.random()<.5?-1:1)*Math.min(80,d*.22),cx=(from.x+to.x)/2-dy/(d||1)*bend,cy=(from.y+to.y)/2+dx/(d||1)*bend;
    var nx=-dy/(d||1),ny=dx/(d||1),wa=Math.min(4,d*.02),ph=rnd(0,6.28);
    c.style.opacity=1;var t0=performance.now();
    return new Promise(function(res){(function f(now){
      var k=Math.min(1,(now-t0)/ms),e=k<.5?8*k*k*k*k:1-Math.pow(-2*k+2,4)/2,u=1-e,w=Math.sin(k*9+ph)*wa*(1-k)*(k<.08?k/.08:1),
      x=u*u*from.x+2*u*e*cx+e*e*to.x+nx*w,y=u*u*from.y+2*u*e*cy+e*e*to.y+ny*w;
      c.style.transform='translate('+x+'px,'+y+'px)';
      if(onf)onf(x,y,k);
      if(k<1)requestAnimationFrame(f);else{c._p=to;res()}})(t0)})}
  function click(c){return wait(rnd(130,210)).then(function(){c.classList.remove('down');void c.offsetWidth;c.classList.add('down');return wait(120)})}
  function click(c){return wait(rnd(130,210)).then(function(){c.classList.remove('down');void c.offsetWidth;c.classList.add('down');return wait(120)})}
  function box(w){
    var b=B(),r=w.getBoundingClientRect(),x=r.left-b.left-6,y=r.top-b.top+r.height*.1,ww=r.width+12,h=r.height*.82;
    var e=document.createElement('div');e.className='qb-box';e.style.cssText='left:'+x+'px;top:'+y+'px;width:'+ww+'px;height:'+h+'px';layer.appendChild(e);return e}
  function place(k,c){
    var w=ws[k];
    return run(c,async function(){
      var sel=box(w);
      await go(c,pt(w,rnd(.4,.7),rnd(.7,.9)),rnd(650,950));
      sel.classList.add('on');await click(c);
      w.classList.add('on');
      await wait(260);sel.classList.remove('on');setTimeout(function(){sel.remove()},350)})}
  function del(k,c){
    var w=ws[k];
    return run(c,async function(){
      var sel=box(w);
      await go(c,pt(w,.5,.8),rnd(600,850));
      sel.classList.add('on');await click(c);
      var s0={x:c._p.x,y:c._p.y},tp=pt(trash,.5,.5);
      w.style.transition='none';sel.classList.remove('on');setTimeout(function(){sel.remove()},300);
      await go(c,tp,rnd(700,950),function(x,y,k2){
        var s=1-.8*k2;w.style.transform='translate('+(x-s0.x)+'px,'+(y-s0.y)+'px) scale('+s+')';w.style.opacity=k2>.82?String(Math.max(0,1-(k2-.82)/.18)):'1'});
      trash.classList.add('hit');setTimeout(function(){trash.classList.remove('hit')},400);
      w.classList.remove('on');w.style.transform='';w.style.opacity='';
      void w.offsetWidth;w.style.transition=''})}
  var vis=false;
  async function gate(){while(!vis)await wait(300)}
  async function loop(){
    var i=0;trash.classList.add('on');
    while(true){
      await gate();
      var k=i%ws.length;
      await place(k,C[i%4]);
      var b=B();run(C[(i+3)%4],function(){return go(C[(i+3)%4],{x:rnd(.1,.9)*b.width,y:rnd(.15,.85)*b.height},rnd(1200,1800))});
      await wait(2000);
      del(k,C[(i+2)%4]);
      await wait(1100);i++}}
  new IntersectionObserver(function(a){vis=a[0].isIntersecting},{threshold:.25}).observe(hero);
  loop();
})();

/* liquid glass "View case" badge: follows the cursor, lens distortion + chromatic aberration, text adapts to the image */
(function(){
  var $=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
  var frames=$(".stk-frame");if(!frames.length||!matchMedia("(hover:hover) and (pointer:fine)").matches)return;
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
  function build(b){
    var w=Math.round(b.offsetWidth),h=Math.round(b.offsetHeight);if(!w||!h)return;
    var id=b.dataset.lid||(b.dataset.lid="lgb"+(++n)),old=document.getElementById(id);if(old)old.remove();
    var S=MAXPX*2,f=document.createElementNS(NS,"filter");f.id=id;f.setAttribute("x","0");f.setAttribute("y","0");f.setAttribute("width","100%");f.setAttribute("height","100%");f.setAttribute("color-interpolation-filters","sRGB");
    var ch=[["r",1+AB,"1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],["g",1,"0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],["b",1-AB,"0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"]];
    var s='<feImage href="'+map(w,h)+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="none" result="m"/>';
    ch.forEach(function(c){s+='<feDisplacementMap in="SourceGraphic" in2="m" scale="'+S*c[1]+'" xChannelSelector="R" yChannelSelector="G" result="d'+c[0]+'"/><feColorMatrix in="d'+c[0]+'" type="matrix" values="'+c[2]+'" result="'+c[0]+'"/>'});
    s+='<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>';
    f.innerHTML=s;defs.appendChild(f);
    b.style.webkitBackdropFilter=b.style.backdropFilter="url(#"+id+") blur(4px) saturate(1.5) brightness(1.06)";
  }
  var tmp=document.createElement("canvas");tmp.width=tmp.height=24;var tx=tmp.getContext("2d",{willReadFrequently:true});
  function lin(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}
  function ss(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
  function lum(fr,b){ /* luminance of the visible image under the badge (object-fit:cover mapping) */
    var im=fr.querySelector(".stk-img.on");if(!im||!im.naturalWidth)return null;
    var F=fr.getBoundingClientRect(),B=b.getBoundingClientRect(),s=Math.max(F.width/im.naturalWidth,F.height/im.naturalHeight),
        ox=(im.naturalWidth*s-F.width)/2,oy=(im.naturalHeight*s-F.height)/2;
    var sx=(B.left-F.left+ox)/s,sy=(B.top-F.top+oy)/s,sw=B.width/s,sh=B.height/s;
    sx=Math.max(0,Math.min(im.naturalWidth-1,sx));sy=Math.max(0,Math.min(im.naturalHeight-1,sy));
    sw=Math.max(1,Math.min(im.naturalWidth-sx,sw));sh=Math.max(1,Math.min(im.naturalHeight-sy,sh));
    var d;try{tx.drawImage(im,sx,sy,sw,sh,0,0,24,24);d=tx.getImageData(0,0,24,24).data}catch(e){return null}
    var L=0;for(var i=0;i<d.length;i+=4)L+=.2126*lin(d[i])+.7152*lin(d[i+1])+.0722*lin(d[i+2]);
    return L/(d.length/4)*.9+.05;
  }
  frames.forEach(function(fr){
    var b=fr.querySelector(".stk-badge");if(!b)return;
    var raf=0,g=0,t=0,run=false,tick=0;
    function home(){var F=fr.getBoundingClientRect();b.style.setProperty("--x","18px");b.style.setProperty("--y",(F.height-b.offsetHeight-18)+"px")}
    function frame(){
      if(!run)return;
      if(!(tick++%2)){var L=lum(fr,b);if(L!=null)g=ss(.25,.37,L)}
      t+=(g-t)*.09;if(Math.abs(g-t)<.002)t=g;
      var c=Math.round(255-241*t),c2=Math.round(255-239*t),c3=Math.round(255-223*t),sh=Math.round(t*255);
      b.style.setProperty("--gt","rgb("+c+","+c2+","+c3+")");
      b.style.setProperty("--gs","0 1px 7px rgba("+sh+","+sh+","+sh+","+(.35+t*.15).toFixed(2)+")");
      raf=requestAnimationFrame(frame);
    }
    function start(){if(run)return;run=true;raf=requestAnimationFrame(frame)}
    function stop(){run=false;cancelAnimationFrame(raf);fr.classList.remove("ptr")}
    fr.addEventListener("pointerenter",start);
    fr.addEventListener("pointermove",function(e){
      var F=fr.getBoundingClientRect();fr.classList.add("ptr");
      b.style.setProperty("--x",Math.round(e.clientX-F.left-b.offsetWidth/2)+"px");
      b.style.setProperty("--y",Math.round(e.clientY-F.top-b.offsetHeight/2)+"px");
    });
    fr.addEventListener("pointerleave",function(){stop();home()});
    fr.addEventListener("focus",function(){home();start()});
    fr.addEventListener("blur",stop);
    function prep(){home();if(lens)build(b)}
    prep();addEventListener("load",prep);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(prep);
    if(window.ResizeObserver)new ResizeObserver(prep).observe(fr);
  });
})();
