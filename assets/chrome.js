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
  if(hdr){hdr.classList.toggle("s",y>20);hdr.style.setProperty("--p",h>0?(y/h).toFixed(4):0)}}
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
