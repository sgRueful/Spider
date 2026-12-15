// «Runner»: правила и ход времени — без рисования. Работает и в браузере (window.RUNNER), и в node (для проверки уровней).
// Уровень — строки одинаковой длины:
//   ' ' пусто, '#' кирпич (можно прокопать), '=' камень, 'H' лестница, '-' перекладина, '$' золото,
//   'S' лестница, которая появится, когда собрано всё золото, 'P' герой, 'E' страж.
// Время идёт тиками по 50 мс. Существа переходят из клетки в клетку целиком: ход занимает несколько тиков,
// между клетками рисуем плавно.
(function(root){
'use strict';
const TICK=50;
const T={RUN:4,CLIMB:4,FALL:3,DIG:6,       // герой
  GRUN:7,GCLIMB:8,GFALL:4,                    // стражи — медленнее героя
  HOLE:150,FILL:24,                           // яма открыта 7,5 с, потом 1,2 с зарастает
  TRAP:60,RESPAWN:50,DEAD:30,
  SNAP:2};                                    // притягивание к клетке: фигурка доезжает до неё за 2 тика                // страж сидит в яме 3 с; погибший появляется на месте старта через 2,5 с
const EMPTY=0,BRICK=1,STONE=2,LADDER=3,ROPE=4,HIDDEN=5;
const CH={' ':EMPTY,'#':BRICK,'=':STONE,'H':LADDER,'-':ROPE,'S':HIDDEN,'$':EMPTY,'P':EMPTY,'E':EMPTY};

function parse(rows){
  const H=rows.length,W=Math.max(...rows.map(r=>r.length));
  const map=new Array(W*H).fill(EMPTY),gold=[],guards=[];let p=-1;
  rows.forEach((r,y)=>{for(let x=0;x<W;x++){const c=r[x]||' ',i=y*W+x;map[i]=CH[c]??EMPTY;
    if(c==='$')gold.push(i);else if(c==='P')p=i;else if(c==='E')guards.push(i)}});
  return{W,H,map,gold,guards,p};
}

// rnd — простой повторяемый генератор, чтобы партию можно было проверять
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function ent(i,W){const x=i%W,y=i/W|0;return{x,y,tx:x,ty:y,t:0,dur:1,act:'stand',face:1}}

function Game(level,seed){
  const L=typeof level.W==='number'?level:parse(level);
  this.W=L.W;this.H=L.H;this.map=L.map.slice();
  this.gold=new Set(L.gold);
  this.holes=new Map();     // клетка → тиков до того, как яма зарастёт целиком
  this.p=ent(L.p,L.W);
  this.guards=L.guards.map(i=>Object.assign(ent(i,L.W),{sx:i%L.W,sy:i/L.W|0,carry:0,carryN:0,trap:0,gone:0,think:0}));
  this.total=L.gold.length;
  this.revealed=false;this.tick=0;this.state='play';this.deadT=0;
  this.input={dir:null,dig:0};
  this.rnd=mulberry(seed||1);
  this.events=[];           // для звуков и надписей: 'gold', 'dig', 'trap', 'kill', 'reveal', 'die', 'win'
}
const G=Game.prototype;
G.left=function(){return this.gold.size+this.guards.reduce((s,g)=>s+(g.carry?1:0),0)};
G.tile=function(x,y){if(x<0||y<0||x>=this.W||y>=this.H)return STONE;const m=this.map[y*this.W+x];return m===HIDDEN?(this.revealed?LADDER:EMPTY):m};
G.brick=function(x,y){return this.tile(x,y)===BRICK&&!this.holes.has(y*this.W+x)};
G.solid=function(x,y){const t=this.tile(x,y);return t===STONE||(t===BRICK&&!this.holes.has(y*this.W+x))};
G.pass=function(x,y){return x>=0&&x<this.W&&y>=0&&y<this.H&&!this.solid(x,y)};
G.ladder=function(x,y){return this.tile(x,y)===LADDER};
G.rope=function(x,y){return this.tile(x,y)===ROPE};
G.hole=function(x,y){return this.holes.has(y*this.W+x)};
// страж в клетке (стоит, сидит в яме или как раз туда идёт)
G.guardAt=function(x,y,not){return this.guards.find(g=>g!==not&&!g.gone&&((g.x===x&&g.y===y)||(g.t>0&&g.tx===x&&g.ty===y)))};
// можно стоять на голове стража: он стоит на месте или сидит в яме
G.headAt=function(x,y,not){return this.guards.some(g=>g!==not&&!g.gone&&g.x===x&&g.y===y&&(g.trap>0||g.t===0&&g.act!=='fall'))};
// опора: дно поля, лестница или перекладина в клетке, под ногами камень, целый кирпич, лестница или голова стража
G.support=function(x,y,self){
  if(y>=this.H-1)return true;
  if(this.ladder(x,y)||this.rope(x,y))return true;
  if(this.solid(x,y+1)||this.ladder(x,y+1))return true;
  return this.headAt(x,y+1,self);
};
G.move=function(e,x,y,dur,act){e.tx=x;e.ty=y;e.t=dur;e.dur=dur;e.act=act;if(x!==e.x)e.face=x>e.x?1:-1};
// положение для рисования: от клетки (x,y) к (tx,ty)
G.pos=function(e){const k=e.t>0?1-e.t/e.dur:0;return[e.x+(e.tx-e.x)*k,e.y+(e.ty-e.y)*k]};

G.canDig=function(d,cx,cy){
  const p=this.p,X=cx==null?p.x:cx,y=cy==null?p.y:cy,x=X+d;
  if(!this.brick(x,y+1)||this.rope(X,y))return false;
  const t=this.tile(x,y);
  if(t!==EMPTY||this.gold.has(y*this.W+x))return false;
  return!this.guardAt(x,y)&&!this.guardAt(x,y+1);
};

// ---------- герой ----------
G.heroIdle=function(){
  const p=this,e=p.p,{x,y}=e,inp=p.input;
  if(!p.support(x,y,null)){p.move(e,x,y+1,T.FALL,'fall');return}
  if(inp.dig&&p.canDig(inp.dig)){e.face=inp.dig;e.act='dig';e.t=e.dur=T.DIG;e.tx=x;e.ty=y;e.digAt=(y+1)*p.W+x+inp.dig;p.events.push('dig');return}
  const d=inp.dir;
  if(d==='L'||d==='R'){const nx=x+(d==='L'?-1:1);e.face=d==='L'?-1:1;
    if(p.pass(nx,y)){p.move(e,nx,y,T.RUN,p.rope(nx,y)?'rope':'run');return}}
  else if(d==='U'){if(p.ladder(x,y)&&p.pass(x,y-1)){p.move(e,x,y-1,T.CLIMB,'climb');return}}
  else if(d==='D'){if(p.pass(x,y+1)){
    if(p.ladder(x,y)||p.ladder(x,y+1)){p.move(e,x,y+1,T.CLIMB,'climb');return}
    if(p.rope(x,y)){p.move(e,x,y+1,T.FALL,'fall');return}}}
  e.act=p.rope(x,y)?'hang':p.ladder(x,y)?'ladder':'stand';
};
// Примагничивание: на бегу нажали «копать» или «вверх/вниз» у лестницы — герой не ждёт конца шага,
// а притягивается к ближней клетке (меньше половины шага — назад, больше — вперёд) и сразу делает своё.
// Копать: если из ближней клетки нельзя, а из дальней можно — из дальней. Лестница — только ближняя клетка.
G.trySnap=function(){
  const p=this,e=p.p,inp=p.input;
  if(e.act==='fall'||e.act==='dig')return;
  const flat=e.ty===e.y&&e.tx!==e.x;          // к лестнице притягиваем только на бегу по горизонтали
  if(!inp.dig&&!(flat&&(inp.dir==='U'||inp.dir==='D')))return;
  const k=1-e.t/e.dur,from={x:e.x,y:e.y,back:true},to={x:e.tx,y:e.ty,back:false};
  const near=k<.5?from:to,far=k<.5?to:from;
  const ok=c=>c.back||p.support(c.x,c.y,null);
  let c=null;
  if(inp.dig)c=[near,far].find(c=>ok(c)&&p.canDig(inp.dig,c.x,c.y));
  else if(inp.dir==='U')c=ok(near)&&p.ladder(near.x,near.y)&&p.pass(near.x,near.y-1)&&near;
  else c=ok(near)&&(p.ladder(near.x,near.y)||p.ladder(near.x,near.y+1))&&p.pass(near.x,near.y+1)&&near;
  if(!c)return;
  const [px,py]=p.pos(e);
  e.sdx=px-c.x;e.sdy=py-c.y;e.sT=T.SNAP;   // для рисования: доехать от того места, где фигурка видна сейчас
  if(c.back){e.tx=e.x;e.ty=e.y;e.t=0}
  else{e.t=0;p.heroArrive()}               // вперёд — как будто добежал: золото, лестница наверх, выход
};
G.heroArrive=function(){
  const p=this,e=p.p;
  if(e.act==='dig'){p.holes.set(e.digAt,T.HOLE+T.FILL);e.act='stand';return}
  e.x=e.tx;e.y=e.ty;
  const i=e.y*p.W+e.x;
  if(p.gold.has(i)){p.gold.delete(i);p.events.push('gold');p.checkReveal()}
  if(p.left()===0&&e.y===0){p.state='won';p.events.push('win')}
};
G.checkReveal=function(){if(!this.revealed&&this.left()===0){this.revealed=true;this.events.push('reveal')}};

// ---------- стражи ----------
// шаг к герою: поиск в ширину по клеткам, куда страж может пройти (без учёта других стражей)
G.path=function(g){
  const W=this.W,H=this.H,p=this.p,goal=(p.t>0&&p.act!=='dig'?p.ty:p.y)*W+(p.t>0&&p.act!=='dig'?p.tx:p.x);
  const start=g.y*W+g.x;if(start===goal)return null;
  const prev=new Int32Array(W*H).fill(-2);prev[start]=-1;const q=[start];
  const nb=c=>{const x=c%W,y=c/W|0,out=[];
    if(!this.supportStatic(x,y)){if(this.pass(x,y+1))out.push(c+W);return out}
    if(this.pass(x-1,y))out.push(c-1);if(this.pass(x+1,y))out.push(c+1);
    if(this.ladder(x,y)&&this.pass(x,y-1))out.push(c-W);
    if(this.pass(x,y+1)&&(this.ladder(x,y)||this.ladder(x,y+1)||this.rope(x,y)))out.push(c+W);
    return out};
  let found=false;
  for(let h=0;h<q.length;h++){const c=q[h];if(c===goal){found=true;break}for(const n of nb(c))if(prev[n]===-2){prev[n]=c;q.push(n)}}
  if(!found)return null;
  let c=goal;while(prev[c]!==start)c=prev[c];
  return[c%W,c/W|0];
};
// опора без учёта стражей (для поиска пути)
G.supportStatic=function(x,y){return y>=this.H-1||this.ladder(x,y)||this.rope(x,y)||this.solid(x,y+1)||this.ladder(x,y+1)};

G.guardIdle=function(g){
  const p=this,{x,y}=g;
  if(!p.support(x,y,g)){if(!p.guardAt(x,y+1,g)){p.move(g,x,y+1,T.GFALL,'fall')}return}
  let to=p.path(g);
  if(!to){ // пути нет — хотя бы в сторону героя
    const dx=Math.sign(p.p.x-x);if(dx&&p.pass(x+dx,y))to=[x+dx,y];}
  if(!to){g.act=p.rope(x,y)?'hang':'stand';return}
  const [nx,ny]=to;
  if(p.guardAt(nx,ny,g)){g.act=p.rope(x,y)?'hang':'stand';return}
  const act=ny<y?'climb':ny>y?(p.ladder(x,y)||p.ladder(nx,ny)?'climb':'fall'):p.rope(nx,ny)?'rope':'run';
  p.move(g,nx,ny,act==='fall'?T.GFALL:act==='climb'?T.GCLIMB:T.GRUN,act);
};
G.guardArrive=function(g){
  const p=this;g.x=g.tx;g.y=g.ty;
  const i=g.y*p.W+g.x;
  if(p.holes.has(i)){ // попал в яму: сидит, золото выкладывает наверх
    g.trap=T.TRAP;g.act='trap';p.events.push('trap');
    if(g.carry){const a=i-p.W;if(g.y>0&&p.tile(g.x,g.y-1)===EMPTY&&!p.gold.has(a)){p.gold.add(a);g.carry=0}}
    return;
  }
  g.act='stand';
  if(!g.carry&&p.gold.has(i)&&p.rnd()<.5){p.gold.delete(i);g.carry=1;g.carryN=12+Math.floor(p.rnd()*24)}
  else if(g.carry&&--g.carryN<=0&&p.tile(g.x,g.y)===EMPTY&&!p.gold.has(i)&&(p.solid(g.x,g.y+1)||g.y>=p.H-1)){p.gold.add(i);g.carry=0}
};
// вылезти из ямы: наверх и вбок — к герою, если там свободно
G.guardOut=function(g){
  const p=this,{x,y}=g;
  if(!p.pass(x,y-1)||p.guardAt(x,y-1,g)){g.trap=8;return}
  const pref=Math.sign(p.p.x-x)||1;
  for(const d of [pref,-pref])if(p.pass(x+d,y-1)&&!p.guardAt(x+d,y-1,g)&&p.supportStatic(x+d,y-1)){p.move(g,x+d,y-1,T.GCLIMB+2,'out');return}
  p.move(g,x,y-1,T.GCLIMB,'out');
};
G.killGuard=function(g){g.gone=T.RESPAWN;g.trap=0;g.t=0;g.carry=0;this.events.push('kill')};

// ---------- один тик ----------
G.step=function(){
  if(this.state!=='play'){if(this.state==='dead')this.deadT++;return}
  this.tick++;
  const p=this.p;
  // ямы: зарастают; кто внутри — гибнет
  for(const [c,t] of this.holes){
    if(t>1){this.holes.set(c,t-1);continue}
    this.holes.delete(c);
    const x=c%this.W,y=c/this.W|0;
    if(p.x===x&&p.y===y&&!(p.t>0&&p.ty!==y&&1-p.t/p.dur>.5)){this.die();return}
    for(const g of this.guards)if(!g.gone&&g.x===x&&g.y===y)this.killGuard(g);
  }
  // герой
  if(p.sT>0)p.sT--;
  if(p.t>0)this.trySnap();
  if(this.state!=='play')return;
  if(p.t>0){p.t--;if(p.t===0)this.heroArrive()}
  if(this.state!=='play')return;
  if(p.t===0)this.heroIdle();
  // стражи
  for(const g of this.guards){
    if(g.gone){if(--g.gone===0){ // появляется на месте старта, если там свободно
        if(this.guardAt(g.sx,g.sy,g)||p.x===g.sx&&p.y===g.sy){g.gone=10;continue}
        Object.assign(g,{x:g.sx,y:g.sy,tx:g.sx,ty:g.sy,t:0,act:'born'});}
      continue}
    if(g.trap>0){if(--g.trap===0)this.guardOut(g);continue}
    if(g.t>0){g.t--;if(g.t===0)this.guardArrive(g);continue}
    if(g.think>0){g.think--;continue}
    this.guardIdle(g);
  }
  // встреча со стражем
  const [px,py]=this.pos(p);
  for(const g of this.guards){if(g.gone)continue;const [gx,gy]=this.pos(g);
    if(Math.abs(gx-px)<.6&&Math.abs(gy-py)<.6){this.die();return}}
};
G.die=function(){this.state='dead';this.deadT=0;this.events.push('die')};

const api={TICK,T,EMPTY,BRICK,STONE,LADDER,ROPE,HIDDEN,parse,Game,mulberry};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RUNNER=api;
})(this);
