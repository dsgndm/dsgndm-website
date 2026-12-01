(function(){
"use strict";
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
var root=document.documentElement;
root.classList.add("anim");
var $=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};

/* theme */
function applyTheme(t){root.setAttribute("data-theme",t);try{localStorage.setItem("theme",t)}catch(e){}}
try{var st=localStorage.getItem("theme");if(st)root.setAttribute("data-theme",st)}catch(e){}
$(".thm").forEach(function(b){b.addEventListener("click",function(){
  var cur=root.getAttribute("data-theme")||"light";
  applyTheme(cur==="dark"?"light":"dark");})});

/* header: scrolled state + progress hairline */
var hdr=$(".hdr")[0];
function onScroll(){
  var y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  if(hdr){hdr.classList.toggle("s",y>20);hdr.style.setProperty("--p",h>0?(y/h).toFixed(4):0)}
}
addEventListener("scroll",onScroll,{passive:true});onScroll();

/* mobile menu */
var mb=$(".menu-b")[0],mm=$(".mm")[0];
if(mb&&mm){mb.addEventListener("click",function(){var o=mm.classList.toggle("open");mb.textContent=o?"Close":"Menu";mb.setAttribute("aria-expanded",o)});
  $("a",mm).forEach(function(a){a.addEventListener("click",function(){mm.classList.remove("open");mb.textContent="Menu"})})}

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
  var rail=$(".rail")[0],ticks=rail?$("i",rail):[],raf=0,sm=[];
  function frame(){
    raf=0;var vh=innerHeight,cur=-1,again=false;
    items.forEach(function(it,i){
      var r=it.getBoundingClientRect();
      if(r.top<vh*.5&&r.bottom>vh*.5)cur=i;
      var nx=items[i+1],inn=$(".stk-in",it)[0],dim=$(".stk-dim",it)[0];
      if(!nx||reduce)return;
      var tgt=Math.min(1,Math.max(0,1-nx.getBoundingClientRect().top/vh));
      var p=sm[i]==null?tgt:sm[i];p+=(tgt-p)*.18;if(Math.abs(tgt-p)<.0008)p=tgt;else again=true;sm[i]=p;
      inn.style.transform="scale("+(1-.08*p).toFixed(4)+")";
      if(dim)dim.style.opacity=(.55*p).toFixed(3);
    });
    if(again)req();
    if(rail){rail.classList.toggle("show",cur>=0);ticks.forEach(function(t,i){t.classList.toggle("on",i===cur)})}
  }
  function req(){if(!raf)raf=requestAnimationFrame(frame)}
  addEventListener("scroll",req,{passive:true});addEventListener("resize",req);frame();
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
  function fit(){$(".stk-t").forEach(function(t){t.style.fontSize="";var room=t.parentNode.clientWidth-(innerWidth>700?260:60);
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
    layout();var n=$("#n")[0];if(n)n.textContent=cards.filter(function(c){return !c.hidden}).length;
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
  var l=document.querySelector(".logo");if(!l||l.dataset.split)return;l.dataset.split=1;
  var html="",i=0;
  [].slice.call(l.childNodes).forEach(function(n){
    if(n.nodeType===3){n.textContent.split("").forEach(function(c){html+='<span class="lm"><span class="lc" style="--i:'+(i++)+'">'+c+'</span></span>'})}
    else if(n.nodeType===1){html+='<span class="lm"><i class="lc" style="--i:'+(i++)+'">'+n.textContent+'</i></span>'}
  });
  l.innerHTML=html;
  requestAnimationFrame(function(){l.classList.add("lin")});
})();

/* About quote band: Figma-style cursors type the sentence */
(function(){
  var band=document.querySelector('.qband');if(!band)return;
  var p=band.querySelector('.qb-t');if(!p)return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window))return;
  var es=document.documentElement.lang==='es';
  var labels=es?['Creatividad','Detalle','Empatía','Claridad']:['Creativity','Detail','Empathy','Clarity'];
  var tints=['#ffffff','#C9D0FF','#ffffff','#ffffff'];
  var full=p.textContent;p.setAttribute('aria-label',full);
  var em=p.querySelector('em'),chars=[],tail=[];
  function wrap(node,into){Array.from(node.childNodes).forEach(function(n){
    if(n.nodeType===3){var f=document.createDocumentFragment();Array.from(n.textContent).forEach(function(ch){var s=document.createElement('span');s.className='qc';s.textContent=ch;s.setAttribute('aria-hidden','true');f.appendChild(s);into.push(s)});n.parentNode.replaceChild(f,n)}
    else if(n.nodeType===1)wrap(n,n===em?tail:into)})}
  wrap(p,chars);
  band.classList.add('qb-live');
  // 3 cursors share the sentence up to the highlighted word; the 4th takes the highlighted word
  var N=chars.length,cuts=[0,Math.round(N/3),Math.round(2*N/3),N];
  for(var c=1;c<3;c++){while(cuts[c]<N&&chars[cuts[c]].textContent!==' ')cuts[c]++;cuts[c]=Math.min(cuts[c]+1,N)}
  var segs=[chars.slice(cuts[0],cuts[1]),chars.slice(cuts[1],cuts[2]),chars.slice(cuts[2],cuts[3]),tail];
  var cur=labels.map(function(l,i){var e=document.createElement('div');e.className='qb-c';e.style.setProperty('--cc',tints[i]);e.setAttribute('aria-hidden','true');e.innerHTML='<svg viewBox="0 0 18 22"><path d="M2 1.5v15l4-3.6 3 6.5 2.6-1.2-3-6.3 5.4-.4z"/></svg><span>'+l+'</span>';p.appendChild(e);return e});
  function pos(e,ch){var pr=p.getBoundingClientRect(),r=ch.getBoundingClientRect();e.style.transform='translate('+Math.round(r.right-pr.left-2)+'px,'+Math.round(r.bottom-pr.top-r.height*.25)+'px)'}
  function run(){
    var si=0;
    (function seg(){
      if(si>=segs.length){end();return}
      var list=segs[si],e=cur[si],k=0;
      if(!list.length){si++;seg();return}
      pos(e,list[0]);requestAnimationFrame(function(){e.classList.add('show')});
      var t=setInterval(function(){
        var ch=list[k++];ch.classList.add('on');pos(e,ch);
        if(k>=list.length){clearInterval(t);
          if(si<3){var dx=(si%2?-1:1)*(40+Math.random()*50),dy=-30-Math.random()*40,m=/(-?\d+)px,\s*(-?\d+)px/.exec(e.style.transform);
            setTimeout(function(){e.classList.add('away');e.style.transform='translate('+(+m[1]+dx)+'px,'+(+m[2]+dy)+'px)';e.classList.remove('show')},180)}
          si++;setTimeout(seg,si===3?260:200)}
      },es?34:42);
    })();
  }
  function end(){if(em)em.classList.add('qb-sel')}
  var io=new IntersectionObserver(function(es_){if(es_[0].isIntersecting){io.disconnect();setTimeout(run,450)}},{threshold:.55});
  io.observe(band);
})();
