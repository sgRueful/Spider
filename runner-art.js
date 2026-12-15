// «Runner»: рисование на canvas. Свой рисунок: подземелье, искатель в каске с фонарём, стражи-тени.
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

// ---------- искатель ----------
// pose: stand, run, climb, ladder, hang, rope, fall, dig; ph — фаза шага (0…1); f — куда смотрит (1 вправо, -1 влево)
function hero(c,cx,by,s,pose,ph,f,acc,alpha){
  c.save();c.globalAlpha=alpha==null?1:alpha;c.lineCap='round';c.lineJoin='round';
  c.translate(cx,by);c.scale(1.12,1.12);c.translate(-cx,-by); // чуть крупнее клетки по ширине — так его лучше видно
  const sw=Math.sin(ph*TAU),lw=Math.max(1.8,s*.1);
  const hipY=by-s*.27,shY=by-s*.53,headY=by-s*.73;
  // ноги
  c.strokeStyle='#3a2630';c.lineWidth=lw*1.15;c.beginPath();
  if(pose==='run'){c.moveTo(cx,hipY);c.lineTo(cx+sw*s*.16,by-s*.02);c.moveTo(cx,hipY);c.lineTo(cx-sw*s*.16,by-s*.02)}
  else if(pose==='climb'||pose==='ladder'){const a=pose==='climb'?sw:0;c.moveTo(cx-s*.07,hipY);c.lineTo(cx-s*.12,by-s*.06-a*s*.08);c.moveTo(cx+s*.07,hipY);c.lineTo(cx+s*.12,by-s*.06+a*s*.08)}
  else if(pose==='hang'||pose==='rope'||pose==='fall'){const a=pose==='rope'?sw*.08:0;c.moveTo(cx-s*.05,hipY);c.lineTo(cx-s*.1-a*s,by-s*.04);c.moveTo(cx+s*.05,hipY);c.lineTo(cx+s*.1+a*s,by-s*.04)}
  else{c.moveTo(cx-s*.06,hipY);c.lineTo(cx-s*.08,by-s*.02);c.moveTo(cx+s*.06,hipY);c.lineTo(cx+s*.08,by-s*.02)}
  c.stroke();
  // руки
  c.strokeStyle='#f1dcc4';c.lineWidth=lw;c.beginPath();
  if(pose==='climb'||pose==='ladder'){const a=pose==='climb'?sw:0;c.moveTo(cx-s*.1,shY);c.lineTo(cx-s*.18,shY-s*.2+a*s*.1);c.moveTo(cx+s*.1,shY);c.lineTo(cx+s*.18,shY-s*.2-a*s*.1)}
  else if(pose==='hang'||pose==='rope'){c.moveTo(cx-s*.08,shY);c.lineTo(cx-s*.12,by-s*.86);c.moveTo(cx+s*.08,shY);c.lineTo(cx+s*.12,by-s*.86)}
  else if(pose==='fall'){c.moveTo(cx-s*.1,shY);c.lineTo(cx-s*.26,shY-s*.18);c.moveTo(cx+s*.1,shY);c.lineTo(cx+s*.26,shY-s*.18)}
  else if(pose==='dig'){c.moveTo(cx,shY);c.lineTo(cx+f*s*.26,shY+s*.12+sw*s*.05)}
  else if(pose==='run'){c.moveTo(cx,shY);c.lineTo(cx-sw*s*.17,shY+s*.17);c.moveTo(cx,shY);c.lineTo(cx+sw*s*.17,shY+s*.17)}
  else{c.moveTo(cx-s*.1,shY);c.lineTo(cx-s*.14,shY+s*.2);c.moveTo(cx+s*.1,shY);c.lineTo(cx+s*.14,shY+s*.2)}
  c.stroke();
  if(pose==='dig'){ // кирка
    const hx=cx+f*s*.26,hy=shY+s*.12+sw*s*.05;
    c.strokeStyle='#8a5a30';c.lineWidth=lw*.9;c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+f*s*.1,hy+s*.12);c.stroke();
    c.strokeStyle='#cfd6e0';c.lineWidth=lw;c.beginPath();c.moveTo(hx+f*s*.02,hy+s*.16);c.quadraticCurveTo(hx+f*s*.14,hy+s*.08,hx+f*s*.2,hy+s*.18);c.stroke();
  }
  // туловище
  c.fillStyle=acc;rr(c,cx-s*.15,shY-s*.04,s*.3,s*.32,s*.1);c.fill();
  c.fillStyle='rgba(0,0,0,.18)';c.fillRect(cx-s*.15,hipY-s*.04,s*.3,s*.05);
  // голова
  c.fillStyle='#f6e8d6';c.beginPath();c.arc(cx,headY,s*.15,0,TAU);c.fill();
  c.fillStyle='rgba(255,120,120,.35)';c.beginPath();c.arc(cx+f*s*.03-s*.07,headY+s*.05,s*.03,0,TAU);c.arc(cx+f*s*.03+s*.07,headY+s*.05,s*.03,0,TAU);c.fill();
  const up=pose==='climb'||pose==='ladder'?-s*.02:0;
  c.fillStyle='#2a1a1e';c.beginPath();c.arc(cx+f*s*.05-s*.045,headY+up,s*.025,0,TAU);c.arc(cx+f*s*.05+s*.045,headY+up,s*.025,0,TAU);c.fill();
  // каска с фонарём
  c.fillStyle='#e8b83a';c.beginPath();c.arc(cx,headY-s*.03,s*.16,Math.PI,0);c.closePath();c.fill();
  c.fillStyle='#c6921c';c.fillRect(cx-s*.19,headY-s*.04,s*.38,s*.035);
  c.fillStyle='#fff6c8';c.shadowColor='#ffe38a';c.shadowBlur=s*.3;c.beginPath();c.arc(cx+f*s*.08,headY-s*.11,s*.045,0,TAU);c.fill();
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
  const [px,py]=pos(g.p);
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
