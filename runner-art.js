// «Runner»: рисование на canvas. Свой рисунок: подземелье, герой — белая пиктограмма, стражи-тени.
// RNART.scene(ctx, g, cs, now, acc) — весь кадр (g — RUNNER.Game, cs — размер клетки в css-пикселях).
// RNART.mini(canvas, rows) — маленькая картинка для плитки на главной.
const RNART=(()=>{
const R=RUNNER,TAU=Math.PI*2;
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}

// ---------- клетки ----------
function brick(c,x,y,s,k){ // k — сколько кирпича есть (0…1, снизу вверх) — для зарастающей ямы
  const h=s*(k==null?1:k),top=y+s-h;
  c.save();c.beginPath();c.rect(x,top,s,h);c.clip();
  const gr=c.createLinearGradient(0,y,0,y+s);gr.addColorStop(0,'#c27650');gr.addColorStop(1,'#9a5034');
  c.fillStyle=gr;rr(c,x+.5,y+.5,s-1,s-1,s*.08);c.fill();
  c.strokeStyle='rgba(50,18,10,.55)';c.lineWidth=Math.max(1,s*.05);c.beginPath();
  c.moveTo(x,y+s/2);c.lineTo(x+s,y+s/2);
  c.moveTo(x+s*.5,y+1);c.lineTo(x+s*.5,y+s/2);c.moveTo(x+s*.22,y+s/2);c.lineTo(x+s*.22,y+s-1);c.moveTo(x+s*.78,y+s/2);c.lineTo(x+s*.78,y+s-1);
  c.stroke();
  c.fillStyle='rgba(255,220,190,.18)';c.fillRect(x+s*.06,y+s*.06,s*.88,s*.07);c.fillRect(x+s*.06,y+s*.56,s*.88,s*.06);
  c.restore();
}
function stone(c,x,y,s){
  const gr=c.createLinearGradient(x,y,x+s,y+s);gr.addColorStop(0,'#7c8494');gr.addColorStop(1,'#4b5260');
  c.fillStyle=gr;rr(c,x+.5,y+.5,s-1,s-1,s*.14);c.fill();
  c.fillStyle='rgba(255,255,255,.16)';rr(c,x+s*.12,y+s*.1,s*.5,s*.12,s*.06);c.fill();
  c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.arc(x+s*.68,y+s*.64,s*.1,0,TAU);c.arc(x+s*.32,y+s*.72,s*.06,0,TAU);c.fill();
}
function ladder(c,x,y,s,glow){
  c.save();
  if(glow){c.shadowColor=glow;c.shadowBlur=s*.5}
  c.strokeStyle='#e2b072';c.lineWidth=Math.max(1.5,s*.09);c.lineCap='round';c.beginPath();
  c.moveTo(x+s*.22,y);c.lineTo(x+s*.22,y+s);c.moveTo(x+s*.78,y);c.lineTo(x+s*.78,y+s);c.stroke();
  c.lineWidth=Math.max(1.2,s*.07);c.beginPath();
  for(const k of [.2,.5,.8]){c.moveTo(x+s*.22,y+s*k);c.lineTo(x+s*.78,y+s*k)}c.stroke();
  c.restore();
}
function rope(c,x,y,s){
  c.strokeStyle='#dcc9a6';c.lineWidth=Math.max(1.5,s*.07);c.beginPath();c.moveTo(x,y+s*.16);c.lineTo(x+s,y+s*.16);c.stroke();
  c.fillStyle='#bfa77f';c.beginPath();c.arc(x+s*.5,y+s*.16,s*.06,0,TAU);c.fill();
}
function gold(c,x,y,s,t){
  const w=s*.56,h=s*.26,gx=x+(s-w)/2,gy=y+s-h-s*.06,b=Math.sin(t/300+x)*s*.015;
  c.save();c.translate(0,b);
  c.shadowColor='rgba(255,210,80,.55)';c.shadowBlur=s*.25;
  const gr=c.createLinearGradient(0,gy,0,gy+h);gr.addColorStop(0,'#fff0a0');gr.addColorStop(.5,'#ffc93c');gr.addColorStop(1,'#c98a12');
  c.fillStyle=gr;c.beginPath();c.moveTo(gx+w*.16,gy);c.lineTo(gx+w*.84,gy);c.lineTo(gx+w,gy+h);c.lineTo(gx,gy+h);c.closePath();c.fill();
  c.shadowBlur=0;c.fillStyle='rgba(255,255,255,.7)';c.fillRect(gx+w*.26,gy+h*.22,w*.3,h*.16);
  c.restore();
}

// ---------- искатель: белая пиктограмма, как человечек на дорожном знаке ----------
// Круглая голова отдельно от туловища, толстые линии с круглыми концами, сгибы в коленях и локтях.
// Дальние рука и нога бледнее — видно, какая нога впереди.
// pose: stand, run, climb, ladder, hang, rope, fall, dig; ph — фаза шага (0…1); f — куда смотрит (1 вправо, -1 влево)
const INK='#f4efe6';
function hero(c,cx,by,s,pose,ph,f,acc,alpha){
  const sn=Math.sin(ph*TAU),mx=Math.max;
  if(pose==='ladder'||pose==='climb')return climber(c,cx,by,s,pose==='climb'?sn:0,alpha);
  if(pose==='rope')pose='hang';
  const k=pose==='hang'?sn:0;
  // углы от вертикали вниз, плюс — вперёд; [угол бедра или плеча, сгиб колена или локтя]
  const P={
    run:{lean:.14,l:[[.5*sn,.25+.45*mx(0,-sn)],[-.5*sn,.25+.45*mx(0,sn)]],a:[[-.6*sn,.4+.8*mx(0,-sn)],[.6*sn,.4+.8*mx(0,sn)]]},
    hang:{lean:0,l:[[.12+.08*k,.2],[-.08+.08*k,.2]],a:[[2.95,0],[3.33,0]]},
    fall:{lean:-.05,l:[[.35,.8],[-.25,.4]],a:[[2.3,.3],[-2.3,-.3]]},
    dig:{lean:.35,l:[[.45,.35],[-.35,.15]],a:[[.95+.35*sn,.45],[.75+.35*sn,.55]]}
  }[pose]||{lean:0,l:[[.08,.05],[-.08,.05]],a:[[.15,.15],[-.15,.15]]};
  const X=v=>cx+f*v*s,Y=v=>by+v*s;
  const hip=[0,-.38],neck=[Math.sin(P.lean)*.27,hip[1]-Math.cos(P.lean)*.27];
  const sh=[neck[0]-Math.sin(P.lean)*.04,neck[1]+Math.cos(P.lean)*.04];
  const seg=(o,a,L)=>[o[0]+Math.sin(a)*L,o[1]+Math.cos(a)*L];
  const limbs=(arr,o,L1,L2,sign)=>arr.map(([a,b])=>{const kn=seg(o,a,L1);return[o,kn,seg(kn,a+sign*b,L2)]});
  const legs=limbs(P.l,hip,.19,.19,-1),arms=limbs(P.a,sh,.15,.14,1);
  const A=alpha==null?1:alpha;
  c.save();c.strokeStyle=c.fillStyle=INK;c.lineCap='round';c.lineJoin='round';
  c.translate(cx,by);c.scale(1.12,1.12);c.translate(-cx,-by); // чуть крупнее — на телефоне клетка маленькая
  c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=s*.06;c.shadowOffsetY=s*.02;
  const line=(w,...pts)=>{c.lineWidth=w*s;c.beginPath();c.moveTo(X(pts[0][0]),Y(pts[0][1]));for(const q of pts.slice(1))c.lineTo(X(q[0]),Y(q[1]));c.stroke()};
  c.globalAlpha=A*.55;line(.1,...arms[1]);line(.12,...legs[1]);c.globalAlpha=A;
  line(.18,hip,neck);
  line(.12,...legs[0]);
  const head=[neck[0]+Math.sin(P.lean)*.15,neck[1]-Math.cos(P.lean)*.15];
  c.beginPath();c.arc(X(head[0]),Y(head[1]),.1*s,0,TAU);c.fill();
  if(pose==='dig'){ // кирка: рукоять от рук вперёд-вниз, на конце изогнутая головка поперёк
    const h=arms[0][2],E=[h[0]+.2,h[1]+.18],n=[-.67,.74];
    line(.06,h,E);c.lineWidth=.07*s;c.beginPath();c.moveTo(X(E[0]-.13*n[0]),Y(E[1]-.13*n[1]));
    c.quadraticCurveTo(X(E[0]+.06),Y(E[1]+.05),X(E[0]+.13*n[0]),Y(E[1]+.13*n[1]));c.stroke()}
  line(.1,...arms[0]);
  c.restore();
}
// на лестнице — вид со спины: руки в стороны держатся за обе тетивы, ноги на перекладинах.
// k от -1 до 1 — фаза: одна рука и противоположная нога выше, потом наоборот
function climber(c,cx,by,s,k,alpha){
  const X=v=>cx+v*s,Y=v=>by+v*s;
  c.save();c.globalAlpha=alpha==null?1:alpha;c.strokeStyle=c.fillStyle=INK;c.lineCap='round';c.lineJoin='round';
  c.translate(cx,by);c.scale(1.12,1.12);c.translate(-cx,-by);
  c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=s*.06;c.shadowOffsetY=s*.02;
  const line=(w,...p)=>{c.lineWidth=w*s;c.beginPath();c.moveTo(X(p[0][0]),Y(p[0][1]));for(const q of p.slice(1))c.lineTo(X(q[0]),Y(q[1]));c.stroke()};
  for(const d of [-1,1]){const u=d*k; // u>0 — эта сторона выше
    line(.1,[d*.07,-.6],[d*.22,-.68-.05*u],[d*.25,-.92-.1*u]);
    line(.12,[d*.06,-.38],[d*.17,-.22-.08*u],[d*.15,-.02-.12*u]);
  }
  line(.18,[0,-.36],[0,-.64]);
  c.beginPath();c.arc(X(0),Y(-.78),.1*s,0,TAU);c.fill();
  c.restore();
}
// ---------- страж-тень ----------
function guard(c,cx,by,s,f,t,carry,alpha,lookX){
  c.save();c.globalAlpha=alpha==null?1:alpha;
  const bob=Math.sin(t/220+cx)*s*.02,top=by-s*.86+bob,w=s*.62;
  c.shadowColor='rgba(150,110,255,.55)';c.shadowBlur=s*.2;
  const gr=c.createLinearGradient(0,top,0,by);gr.addColorStop(0,'#3b2a55');gr.addColorStop(1,'#1b1226');
  c.fillStyle=gr;c.beginPath();
  c.moveTo(cx-w/2,by-s*.06);c.lineTo(cx-w/2,top+w/2);c.arc(cx,top+w/2,w/2,Math.PI,0);c.lineTo(cx+w/2,by-s*.06);
  const n=4,ph=t/160;for(let k=n;k>=0;k--){const xx=cx-w/2+w*k/n;c.lineTo(xx,by-s*.04-(k%2?s*.07:0)-Math.sin(ph+k)*s*.02)}
  c.closePath();c.fill();c.shadowBlur=0;
  // глаза смотрят на героя
  const ex=Math.max(-1,Math.min(1,lookX))*s*.06,ey=top+w*.46;
  c.fillStyle='#ff5d73';c.shadowColor='#ff5d73';c.shadowBlur=s*.25;
  c.beginPath();c.ellipse(cx-s*.1+ex,ey,s*.055,s*.075,0,0,TAU);c.ellipse(cx+s*.1+ex,ey,s*.055,s*.075,0,0,TAU);c.fill();
  c.shadowBlur=0;c.fillStyle='#fff';c.beginPath();c.arc(cx-s*.09+ex,ey-s*.025,s*.018,0,TAU);c.arc(cx+s*.11+ex,ey-s*.025,s*.018,0,TAU);c.fill();
  if(carry){c.restore();c.save();gold(c,cx-s/2,top-s*.62,s*.8,t);}
  c.restore();
}

// ---------- кадр ----------
function scene(c,g,s,now,acc,fr){
  const W=g.W,H=g.H;fr=fr||0;
  // положение между клетками с учётом доли тика, прошедшей после последнего шага
  const pos=e=>{if(e.t<=0)return[e.x,e.y];const k=Math.min(1,1-(e.t-fr)/e.dur);return[e.x+(e.tx-e.x)*k,e.y+(e.ty-e.y)*k]};
  c.fillStyle='rgba(0,0,0,.26)';rr(c,0,0,W*s,H*s,s*.3);c.fill();
  const glow=g.revealed?`rgba(255,215,110,${.45+.35*Math.sin(now/250)})`:null;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x,m=g.map[i],X=x*s,Y=y*s;
    if(m===R.BRICK){
      const h=g.holes.get(i);
      if(h==null){
        if(g.p.act==='dig'&&g.p.t>0&&g.p.digAt===i){c.save();c.globalAlpha=g.p.t/g.p.dur;brick(c,X,Y,s);c.restore();}
        else brick(c,X,Y,s);
      }else{c.fillStyle='rgba(0,0,0,.35)';c.fillRect(X,Y,s,s);if(h<=R.T.FILL)brick(c,X,Y,s,1-h/R.T.FILL)}
    }
    else if(m===R.STONE)stone(c,X,Y,s);
    else if(m===R.LADDER)ladder(c,X,Y,s);
    else if(m===R.ROPE)rope(c,X,Y,s);
    else if(m===R.HIDDEN&&g.revealed)ladder(c,X,Y,s,glow);
    if(g.gold.has(i))gold(c,X,Y,s,now);
  }
  let [px,py]=pos(g.p);
  if(g.p.sT>0){const k=Math.max(0,g.p.sT-fr)/R.T.SNAP;px+=g.p.sdx*k;py+=g.p.sdy*k} // притягивание к клетке — плавно
  for(const q of g.guards){
    if(q.gone)continue;
    const [x,y]=pos(q),sh=q.trap>0&&q.trap<20?Math.sin(now/40)*s*.04:0;
    guard(c,(x+.5)*s+sh,(y+1)*s,s,q.face,now,q.carry,q.act==='born'&&q.t===0&&g.tick%2?.85:1,px-x);
  }
  const p=g.p,ph=p.t>0?Math.min(1,1-(p.t-fr)/p.dur):0;
  let pose=p.act;if(pose==='dig'&&p.t===0)pose='stand';
  if(g.state==='dead'){const k=Math.min(1,g.deadT/R.T.DEAD);c.save();c.translate((px+.5)*s,(py+1)*s);c.rotate(k*1.2*(p.face||1));hero(c,0,0,s,'fall',0,p.face,acc,1-k);c.restore()}
  else hero(c,(px+.5)*s,(py+1)*s,s,pose,(ph+(p.x+p.y)%2*.5)%1,p.face,acc,1);
}

// маленькая картинка для главной: уровень без движения
function mini(cv,rows,acc){
  const g=new R.Game(rows),dpr=window.devicePixelRatio||1,s=Math.floor(Math.min(cv.clientWidth/g.W,cv.clientHeight/g.H))||14;
  cv.width=g.W*s*dpr;cv.height=g.H*s*dpr;cv.style.width=g.W*s+'px';cv.style.height=g.H*s+'px';
  const c=cv.getContext('2d');c.scale(dpr,dpr);
  g.p.act='run';g.p.t=2;g.p.dur=4;g.p.tx=g.p.x+1;g.p.ty=g.p.y;
  scene(c,g,s,0,acc);
}
return{scene,mini,hero,guard,brick,stone,ladder,rope,gold};
})();
