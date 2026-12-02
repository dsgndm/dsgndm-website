(function(){
"use strict";
var root=document.documentElement;
var $=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
/* theme */
function applyTheme(t){root.setAttribute("data-theme",t);try{localStorage.setItem("theme-v2",t)}catch(e){}}
$(".thm").forEach(function(b){
  b.addEventListener("click",function(){root.classList.add("theming");clearTimeout(root._t);root._t=setTimeout(function(){root.classList.remove("theming")},700)},true);
  b.addEventListener("click",function(){var cur=root.getAttribute("data-theme")||"light";applyTheme(cur==="dark"?"light":"dark")})});
/* header: scrolled state + progress hairline */
var hdr=$(".hdr")[0];
function onScroll(){var y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  if(hdr){hdr.classList.toggle("s",y>20)}}
addEventListener("scroll",onScroll,{passive:true});onScroll();
/* mobile menu */
var mb=$(".menu-b")[0],mm=$(".mm")[0];
if(mb&&mm){mb.addEventListener("click",function(){var o=mm.classList.toggle("open");mb.textContent=o?(document.documentElement.lang==="es"?"Cerrar":"Close"):(document.documentElement.lang==="es"?"Menú":"Menu");mb.setAttribute("aria-expanded",o)});
  $("a",mm).forEach(function(a){a.addEventListener("click",function(){mm.classList.remove("open")})})}
/* email / phone assembled on click */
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

/* FAQ: smooth open and close for <details> (height + content fade), respects reduced motion */
(function(){
  var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(document.querySelectorAll('.faq-item'),function(d){
    var s=d.querySelector('summary'),body=d.querySelector('p');if(!s||!body)return;var a=null;
    s.addEventListener('click',function(e){
      e.preventDefault();
      if(rm){d.open=!d.open;return}
      if(a){a.cancel();a=null}
      var from=d.offsetHeight,opening=!d.open;
      if(opening)d.open=true;
      var cs=getComputedStyle(d),to=opening?d.offsetHeight:s.offsetHeight+(cs.boxSizing==='border-box'?parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom):0);
      if(!opening)d.classList.add('closing');
      d.style.overflow='hidden';
      a=d.animate({height:[from+'px',to+'px']},{duration:opening?520:380,easing:'cubic-bezier(.22,1,.36,1)'});
      body.animate({opacity:opening?[0,1]:[1,0],transform:opening?['translateY(-6px)','none']:['none','translateY(-6px)']},{duration:opening?520:260,easing:'ease-out',delay:opening?80:0,fill:'backwards'});
      a.onfinish=function(){a=null;d.style.overflow='';d.classList.remove('closing');if(!opening)d.open=false};
      a.oncancel=function(){d.style.overflow=''};
    });
  });
})();
