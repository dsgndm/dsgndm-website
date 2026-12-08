/* MapLab.world prototype: canvas map engine.
   Data: NYC taxi routes and pickup locations from the open deck.gl sample datasets (MIT),
   MTA subway lines, borough outlines. Bus corridors and street grid are illustrative. */
(function(G){
'use strict';
var REDUCE=matchMedia('(prefers-reduced-motion: reduce)').matches,DPR=Math.min(2,window.devicePixelRatio||1);
var D=null,LOOP=1800,TR=110,ready=[];
var RAMP=[[22,44,60],[23,112,130],[60,160,170],[122,192,174],[242,193,78],[231,63,63]];
function ramp(t,a){t=Math.max(0,Math.min(1,t));var f=t*(RAMP.length-1),i=Math.min(RAMP.length-2,Math.floor(f)),k=f-i,p=RAMP[i],q=RAMP[i+1];return 'rgba('+Math.round(p[0]+(q[0]-p[0])*k)+','+Math.round(p[1]+(q[1]-p[1])*k)+','+Math.round(p[2]+(q[2]-p[2])*k)+','+(a==null?1:a)+')'}
function rnd(i){var x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function sprite(rgb,r){var c=document.createElement('canvas'),s=r*2;c.width=c.height=s;var g=c.getContext('2d'),gr=g.createRadialGradient(r,r,0,r,r,r);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.18,'rgba('+rgb+',1)');gr.addColorStop(.45,'rgba('+rgb+',.35)');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,s,s);return c}
var SPR={g:sprite('122,232,200',24),r:sprite('255,110,100',24),w:sprite('210,240,255',20),y:sprite('242,193,78',18)};

function prep(d){
  d.T=d.trips.map(function(t,i){var v=t[0],xs=[],ys=[],ts=[],t0=t[3];for(var k=1;k<t.length;k+=3){xs.push(t[k]);ys.push(t[k+1]);ts.push(t[k+2]-t0)}
    return {v:v,xs:xs,ys:ys,ts:ts,dur:ts[ts.length-1],off:rnd(i)*LOOP,ox:xs[0],oy:ys[0],dx:xs[xs.length-1],dy:ys[ys.length-1]}});
  d.T=d.T.filter(function(t){return t.dur>40});
  /* metro + bus: cumulative lengths for moving vehicles */
  function cum(l){var c=[0];for(var i=1;i<l.length;i++){var dx=l[i][0]-l[i-1][0],dy=l[i][1]-l[i-1][1];c.push(c[i-1]+Math.sqrt(dx*dx+dy*dy))}return c}
  d.M=[];d.metro.forEach(function(m){m[2].forEach(function(l){if(l.length>1){var c=cum(l);if(c[c.length-1]>40)d.M.push({col:m[0],sym:m[1],l:l,c:c,len:c[c.length-1]})}})});
  d.B=d.bus.map(function(l){var c=cum(l);return {l:l,c:c,len:c[c.length-1]}});
  return d}
function along(o,s){var c=o.c,l=o.l,i=1;while(i<c.length-1&&c[i]<s)i++;var k=(s-c[i-1])/((c[i]-c[i-1])||1);return [l[i-1][0]+(l[i][0]-l[i-1][0])*k,l[i-1][1]+(l[i][1]-l[i-1][1])*k]}
function at(t,u){var ts=t.ts,i=1;while(i<ts.length-1&&ts[i]<u)i++;var k=(u-ts[i-1])/((ts[i]-ts[i-1])||1);k=Math.max(0,Math.min(1,k));return [t.xs[i-1]+(t.xs[i]-t.xs[i-1])*k,t.ys[i-1]+(t.ys[i]-t.ys[i-1])*k,i]}

function GeoMap(canvas,o){
  var self=this;this.c=canvas;this.x=canvas.getContext('2d');this.o=o;this.mode=o.mode||'none';this.layers=o.layers||{};
  this.cx=o.cx||800;this.cy=o.cy||470;this.z=o.z||1;this.T=o.t0||600;this.speed=o.speed||38;this.playing=true;this.last=0;
  this.base=document.createElement('canvas');this.pts=document.createElement('canvas');this.dirty=true;this.visible=false;this.listeners=[];
  if(o.interactive){
    var drag=null;
    canvas.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,cx:self.cx,cy:self.cy,id:e.pointerId};canvas.setPointerCapture(e.pointerId);canvas.classList.add('drag')});
    canvas.addEventListener('pointermove',function(e){if(drag){var s=self.scale();self.cx=drag.cx-(e.clientX-drag.x)/s;self.cy=drag.cy-(e.clientY-drag.y)/s;self.clamp();self.dirty=true;self.req();self.emit('view')}else self.hover(e)});
    function up(){if(drag){drag=null;canvas.classList.remove('drag');self.emit('viewend')}}
    canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
    canvas.addEventListener('pointerleave',function(){var t=self.tip();if(t)t.classList.remove('on')});
    canvas.addEventListener('wheel',function(e){if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();self.zoomAt(e.deltaY<0?1.15:0.87,e)},{passive:false});
    canvas.addEventListener('dblclick',function(e){self.zoomAt(1.6,e)});
  }
  new ResizeObserver(function(){self.resize()}).observe(canvas);
  new IntersectionObserver(function(es){self.visible=es[0].isIntersecting;if(self.visible){self.last=0;self.req()}},{rootMargin:'80px'}).observe(canvas);
}
var P=GeoMap.prototype;
P.on=function(f){this.listeners.push(f)};P.emit=function(e){var s=this;this.listeners.forEach(function(f){f(e,s)})};
P.tip=function(){return this.c.parentNode.querySelector('.tip')};
P.scale=function(){return this.w/(1600/this.z)};
P.clamp=function(){var hw=800/this.z;this.cx=Math.max(Math.min(hw*.5,400),Math.min(1600-Math.min(hw*.5,400),this.cx));this.cy=Math.max(80,Math.min(920,this.cy))};
P.zoomTo=function(z,cx,cy){this.z=Math.max(.9,Math.min(6,z));if(cx!=null){this.cx=cx;this.cy=cy}this.clamp();this.dirty=true;this.req();this.emit('viewend')};
P.zoom=function(f){this.zoomTo(this.z*f)};
P.zoomAt=function(f,e){var r=this.c.getBoundingClientRect(),s=this.scale(),wx=this.cx+(e.clientX-r.left-this.w/2)/s,wy=this.cy+(e.clientY-r.top-this.h/2)/s;var nz=Math.max(.9,Math.min(6,this.z*f)),ns=this.w/(1600/nz);this.z=nz;this.cx=wx-(e.clientX-r.left-this.w/2)/ns;this.cy=wy-(e.clientY-r.top-this.h/2)/ns;this.clamp();this.dirty=true;this.req();this.emit('viewend')};
P.resize=function(){var r=this.c.getBoundingClientRect();if(!r.width)return;this.w=r.width;this.h=r.height;var W=Math.round(r.width*DPR),H=Math.round(r.height*DPR);[this.c,this.base,this.pts].forEach(function(c){c.width=W;c.height=H});this.dirty=true;this.req()};
P.tf=function(g){var s=this.scale();g.setTransform(DPR*s,0,0,DPR*s,DPR*(this.w/2-this.cx*s),DPR*(this.h/2-this.cy*s))};
P.toScreen=function(x,y){var s=this.scale();return [this.w/2+(x-this.cx)*s,this.h/2+(y-this.cy)*s]};
P.inView=function(x,y,m){var s=this.scale(),hx=this.w/2/s+m,hy=this.h/2/s+m;return Math.abs(x-this.cx)<hx&&Math.abs(y-this.cy)<hy};

P.drawBase=function(){if(!D)return;var g=this.base.getContext('2d'),s=this.scale(),self=this,lab=this.o.labels;
  g.setTransform(1,0,0,1,0,0);var wg=g.createLinearGradient(0,0,0,this.base.height);wg.addColorStop(0,'#0A1620');wg.addColorStop(1,'#0C1B26');g.fillStyle=wg;g.fillRect(0,0,this.base.width,this.base.height);this.tf(g);
  /* land with soft coastal glow */
  g.save();g.shadowColor='rgba(122,192,174,.18)';g.shadowBlur=14*DPR;g.fillStyle='#122636';D.land.forEach(function(p){g.beginPath();p.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();g.fill()});g.restore();
  g.lineWidth=.8/s;g.strokeStyle='rgba(122,192,174,.22)';D.land.forEach(function(p){g.beginPath();p.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();g.stroke()});
  g.fillStyle='#14302F';D.parks.forEach(function(p){g.beginPath();p.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();g.fill()});
  var sw=Math.min(1,.45+.15*this.z);
  g.lineWidth=.55/s;g.strokeStyle='rgba(120,160,180,'+(.07+.03*this.z)+')';g.beginPath();D.streets.forEach(function(l){g.moveTo(l[0][0],l[0][1]);for(var i=1;i<l.length;i++)g.lineTo(l[i][0],l[i][1])});g.stroke();
  g.lineWidth=1/s;g.strokeStyle='rgba(140,185,205,.13)';g.beginPath();D.major.forEach(function(l){g.moveTo(l[0][0],l[0][1]);for(var i=1;i<l.length;i++)g.lineTo(l[i][0],l[i][1])});g.stroke();
  g.lineWidth=Math.max(.7,sw*1.3)/s;g.lineCap='round';g.strokeStyle='rgba(150,200,215,.26)';g.beginPath();D.roads.forEach(function(r){g.moveTo(r[0],r[1]);g.lineTo(r[2],r[3])});g.stroke();
  /* buildings, extruded when zoomed in */
  if(this.z>1.7){var k=Math.min(1,(this.z-1.7)/1.2);D.bld.forEach(function(b){var h=b[0]*.012*k;g.fillStyle='rgba(8,18,26,'+(.5*k)+')';g.beginPath();for(var i=1;i<b.length;i+=2)i>1?g.lineTo(b[i]+h*.5,b[i+1]+h*.2):g.moveTo(b[i]+h*.5,b[i+1]+h*.2);g.fill();g.fillStyle='rgba('+(34+b[0]/8|0)+','+(62+b[0]/7|0)+','+(80+b[0]/6|0)+','+(.85*k)+')';g.beginPath();for(i=1;i<b.length;i+=2)i>1?g.lineTo(b[i],b[i+1]-h):g.moveTo(b[i],b[i+1]-h);g.fill()})}
  if(lab){g.setTransform(DPR,0,0,DPR,0,0);g.font='500 11.5px P,sans-serif';g.textBaseline='middle';D.labels.forEach(function(l){var p=self.toScreen(l[0],l[1]);if(p[0]<-60||p[0]>self.w+20||p[1]<10||p[1]>self.h-10)return;g.fillStyle='rgba(10,22,32,.7)';g.fillText(l[2],p[0]+1,p[1]+1);g.fillStyle='rgba(214,232,238,.72)';g.fillText(l[2],p[0],p[1])})}
  /* static pickup density */
  var q=this.pts.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,this.pts.width,this.pts.height);this.tf(q);q.globalCompositeOperation='lighter';var r=Math.max(.9,1.6/Math.sqrt(this.z))/s*Math.sqrt(this.z);
  q.fillStyle='rgba(231,63,63,.26)';D.points.forEach(function(p,i){if(i%2)return;q.fillRect(p[0]-r,p[1]-r,r*2,r*2)});q.fillStyle='rgba(255,140,120,.32)';D.points.forEach(function(p,i){if(!(i%2))return;q.fillRect(p[0]-r*.6,p[1]-r*.6,r*1.2,r*1.2)});
  this.dirty=false;this.bins={}};

P.req=function(){var s=this;if(this.raf)return;this.raf=requestAnimationFrame(function(t){s.raf=0;s.frame(t)})};
P.frame=function(now){if(!D||!this.w)return;var dt=this.last?Math.min(.1,(now-this.last)/1000):0;this.last=now;
  var anim=!REDUCE&&this.visible&&this.playing;if(anim)this.T=(this.T+dt*this.speed)%LOOP;
  if(this.dirty)this.drawBase();var x=this.x,s=this.scale(),T=this.T,L=this.layers,m=this.mode,self=this;
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;x.drawImage(this.base,0,0);
  if(L.pickup||m==='points'){x.globalAlpha=m==='points'?1:.85;x.drawImage(this.pts,0,0);x.globalAlpha=1}
  this.tf(x);
  if(m==='grid'||m==='hexbin')this.drawBins(x,m);
  if(L.metro)this.drawMetro(x,s,T);
  if(L.bus)this.drawBus(x,s,T);
  x.globalCompositeOperation='lighter';
  var heads=this.heads=[];
  if(m==='lines'||L.travel)this.drawTrails(x,s,T,heads);
  else if(m==='arcs')this.drawArcs(x,s,T,heads);
  else this.collect(T,heads);
  if(L.pickup||m==='points'||m==='lines'||L.travel)this.drawEvents(x,s,T);
  x.globalCompositeOperation='source-over';
  if(this.o.onframe)this.o.onframe(this);
  if(anim)this.req()};
P.u=function(t,T){return ((T-t.off)%LOOP+LOOP)%LOOP};
P.collect=function(T,heads){var self=this;D.T.forEach(function(t){var u=self.u(t,T);if(u<=t.dur){var p=at(t,u);heads.push([p[0],p[1],t.v])}})};
P.drawTrails=function(x,s,T,heads){var self=this,bands=[[],[]],B=[TR,TR*.45,TR*.16],dense=this.o.dense;
  x.lineCap='round';x.lineJoin='round';
  var paths=[[new Path2D(),new Path2D(),new Path2D()],[new Path2D(),new Path2D(),new Path2D()]];
  D.T.forEach(function(t,ti){var u=self.u(t,T);if(u>t.dur+TR)return;if(!self.inView(t.ox,t.oy,300)&&!self.inView(t.dx,t.dy,300))return;
    var hd=Math.min(u,t.dur);var h=at(t,hd);
    for(var b=0;b<3;b++){var tl=Math.max(0,u-B[b]);if(tl>=hd)continue;var p=at(t,tl),pa=paths[t.v][b];pa.moveTo(p[0],p[1]);for(var i=p[2];i<h[2];i++)pa.lineTo(t.xs[i],t.ys[i]);pa.lineTo(h[0],h[1])}
    if(u<=t.dur)heads.push([h[0],h[1],t.v,Math.min(1,u/20)])});
  var W=[1.1,1.6,2.1],A=[[.10,.18,.38],[.10,.18,.38]],Cv=['122,232,200','255,120,105'];
  for(var v=0;v<2;v++)for(var b=0;b<3;b++){x.lineWidth=W[b]/s*(dense?.9:1);x.strokeStyle='rgba('+Cv[v]+','+A[v][b]+')';x.stroke(paths[v][b])}
  var r=(dense?9:11)/s;heads.forEach(function(h){x.globalAlpha=h[3];x.drawImage(h[2]?SPR.r:SPR.g,h[0]-r,h[1]-r,r*2,r*2)});x.globalAlpha=1};
P.drawEvents=function(x,s,T){var self=this;D.T.forEach(function(t,i){var u=self.u(t,T);
    if(u<28){var k=u/28;self.ring(x,s,t.ox,t.oy,2+k*9,(1-k)*.55,'122,232,200')}
    else if(u>t.dur&&u<t.dur+36){var k2=(u-t.dur)/36;self.ring(x,s,t.dx,t.dy,2+k2*12,(1-k2)*.6,'255,130,110');if(k2<.4){x.globalAlpha=(1-k2/.4)*.8;var r=7/s;x.drawImage(SPR.r,t.dx-r,t.dy-r,r*2,r*2);x.globalAlpha=1}}})};
P.ring=function(x,s,px,py,r,a,c){x.strokeStyle='rgba('+c+','+a+')';x.lineWidth=1.2/s;x.beginPath();x.arc(px,py,r/s,0,6.3);x.stroke()};
P.drawArcs=function(x,s,T,heads){var self=this;x.lineCap='round';D.T.forEach(function(t,i){var u=self.u(t,T);if(u>t.dur+70)return;
    var dx=t.dx-t.ox,dy=t.dy-t.oy,len=Math.sqrt(dx*dx+dy*dy);if(len<25)return;var h=Math.min(240,len*.5),c1x=(t.ox+t.dx)/2+dy/len*h*.25,c1y=(t.oy+t.dy)/2-h;
    var p=Math.min(1,u/t.dur),fade=u>t.dur?1-(u-t.dur)/70:1;
    /* partial quadratic up to p */
    var ax=t.ox+(c1x-t.ox)*p,ay=t.oy+(c1y-t.oy)*p,bx=c1x+(t.dx-c1x)*p,by=c1y+(t.dy-c1y)*p,ex=ax+(bx-ax)*p,ey=ay+(by-ay)*p;
    var gr=x.createLinearGradient(t.ox,t.oy,t.dx,t.dy);gr.addColorStop(0,'rgba(122,232,200,'+(.05*fade)+')');gr.addColorStop(1,'rgba(255,120,105,'+(.55*fade)+')');
    x.strokeStyle=gr;x.lineWidth=1.3/s;x.beginPath();x.moveTo(t.ox,t.oy);x.quadraticCurveTo(ax,ay,ex,ey);x.stroke();
    if(u<=t.dur){var r=8/s;x.drawImage(p>.5?SPR.r:SPR.g,ex-r,ey-r,r*2,r*2);heads.push([ex,ey,t.v])}
    else{self.ring(x,s,t.dx,t.dy,3+(1-fade)*10,fade*.6,'255,130,110')}})};
P.drawMetro=function(x,s,T){x.lineCap='round';x.lineJoin='round';
  D.M.forEach(function(m){x.strokeStyle=m.col;x.globalAlpha=.22;x.lineWidth=6/s;x.beginPath();m.l.forEach(function(p,j){j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.stroke();x.globalAlpha=.95;x.lineWidth=2/s;x.stroke()});x.globalAlpha=1;
  var r=7/s;x.globalCompositeOperation='lighter';D.M.forEach(function(m,i){var n=Math.max(1,Math.round(m.len/160));for(var k=0;k<n;k++){var ph=((T*2.2+k*m.len/n+i*97)%(m.len*2));var d=ph>m.len?2*m.len-ph:ph;var p=along(m,d);x.drawImage(SPR.w,p[0]-r,p[1]-r,r*2,r*2)}});x.globalCompositeOperation='source-over'};
P.drawBus=function(x,s,T){x.lineCap='round';x.setLineDash([5/s,4/s]);x.lineWidth=1.6/s;x.strokeStyle='rgba(242,193,78,.6)';D.B.forEach(function(b){x.beginPath();b.l.forEach(function(p,j){j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.stroke()});x.setLineDash([]);
  var r=6/s;D.B.forEach(function(b,i){for(var k=0;k<3;k++){var ph=(T*1.1+k*b.len/3+i*53)%(b.len*2),d=ph>b.len?2*b.len-ph:ph,p=along(b,d);x.drawImage(SPR.y,p[0]-r,p[1]-r,r*2,r*2)}})};
P.drawBins=function(x,m){var B=this.bins[m]||(this.bins[m]=bin(m)),hs=this.heads||[],live={};
  hs.forEach(function(h){var k=B.key(h[0],h[1]);live[k]=(live[k]||0)+1});
  B.cells.forEach(function(c){var lv=live[c.k]||0,t=c.v/B.max;x.fillStyle=ramp(t*.85+Math.min(.25,lv*.08),.18+t*.7);x.beginPath();c.poly.forEach(function(p,i){i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();x.fill();if(lv){x.strokeStyle='rgba(255,255,255,'+Math.min(.7,lv*.25)+')';x.lineWidth=1.2/this.scale();x.stroke()}},this)};
function bin(m){var R=m==='hexbin'?11:15,w=Math.sqrt(3)*R,h=1.5*R,cells={},max=0,out=[];
  function key(px,py){if(m==='grid')return Math.floor(px/R)+','+Math.floor(py/R);var row=Math.round(py/h),off=(((row%2)+2)%2)*w/2;return Math.round((px-off)/w)+','+row}
  D.points.forEach(function(p){var k=key(p[0],p[1]);cells[k]=(cells[k]||0)+1});
  Object.keys(cells).forEach(function(k){var v=cells[k];if(v<2)return;var a=k.split(','),c=+a[0],r=+a[1],poly=[];if(m==='grid'){var g=1;poly=[[c*R+g,r*R+g],[c*R+R-g,r*R+g],[c*R+R-g,r*R+R-g],[c*R+g,r*R+R-g]]}else{var cx=c*w+(((r%2)+2)%2)*w/2,cy=r*h;for(var i=0;i<6;i++){var an=Math.PI/180*(60*i-30);poly.push([cx+(R-1)*Math.cos(an),cy+(R-1)*Math.sin(an)])}}var sv=Math.sqrt(v);if(sv>max)max=sv;out.push({k:k,v:sv,poly:poly})});
  return {cells:out,max:max,key:key}}
P.hover=function(e){var tip=this.tip();if(!tip||!D)return;var r=this.c.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,best=null,bd=1e9,self=this;
  D.labels.forEach(function(l){var p=self.toScreen(l[0],l[1]),d=(p[0]-mx)*(p[0]-mx)+(p[1]-my)*(p[1]-my);if(d<bd){bd=d;best=l}});
  if(best&&bd<1600){var n=0,a=0;D.points.forEach(function(p){var dx=p[0]-best[0],dy=p[1]-best[1];if(dx*dx+dy*dy<900)n++});(this.heads||[]).forEach(function(h){var dx=h[0]-best[0],dy=h[1]-best[1];if(dx*dx+dy*dy<1600)a++});
    tip.innerHTML='<b>'+best[2]+'</b><span>'+n.toLocaleString('en-US')+' pickups in sample</span><span>'+a+' vehicles moving nearby</span>';tip.style.transform='translate('+(mx+16)+'px,'+(my-12)+'px)';tip.classList.add('on')}else tip.classList.remove('on')};
P.clock=function(){var m=Math.floor(this.T/60),s=Math.floor(this.T%60);return (m<10?'0':'')+m+':'+(s<10?'0':'')+s};

G.MapLab={GeoMap:GeoMap,LOOP:LOOP,load:function(url,cb){fetch(url).then(function(r){return r.json()}).then(function(d){D=prep(d);cb(D)})},data:function(){return D}};
})(window);
