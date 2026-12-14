// «Буквоград»: правила, словарь, подсчёт очков и бот. Без интерфейса — работает и в браузере, и в node (для проверок).
// Поле n×n (15, 17 или 21), клетка i = y*n+x. Фишка на поле: {l:'к', b:1 — если это «звёздочка» (пустая фишка, 0 очков)}.
// Размер поля функции узнают по длине массива board.
(function(root){
const C=7,ABC='абвгдежзийклмнопрстуфхцчшщъыьэюя',BINGO=20;
const LI={};[...ABC].forEach((c,k)=>{LI[c]=k});
// Сколько фишек каждой буквы в мешке и сколько очков она стоит (свои, подобраны под русский словарь)
const COUNT={а:9,о:10,е:8,и:7,н:6,р:5,т:6,с:6,к:4,л:4,в:4,п:3,м:3,д:3,у:3,я:2,ь:2,г:2,з:2,б:2,ы:2,ч:1,ц:1,й:1,х:1,ж:1,ш:1,ф:1,щ:1,э:1,ю:1,ъ:1,'*':2};
const VAL={а:1,о:1,е:1,и:1,н:1,р:1,т:1,с:1,к:2,л:2,в:2,п:3,м:3,д:3,у:3,я:4,ь:4,г:4,з:4,б:4,ы:5,ч:5,й:5,х:5,ж:6,ш:6,ц:6,ф:7,ю:7,щ:8,э:8,ъ:10,'*':0};
// Бонусные клетки: L2/L3 — буква ×2/×3, W2/W3 — слово ×2/×3. Задаём восьмую часть поля (строка ≤ столбец ≤ середина),
// остальное — отражения. Для каждого размера поля — своя раскладка.
const OCTS={
  15:{W3:[[0,4]],W2:[[1,1],[2,5],[3,7]],L3:[[0,0],[1,6],[4,4]],L2:[[0,7],[1,3],[3,5],[6,6],[5,7]]},
  17:{W3:[[0,5]],W2:[[1,1],[2,6],[4,8],[3,3]],L3:[[0,0],[1,7],[5,5]],L2:[[0,8],[1,3],[3,6],[7,7],[6,8]]},
  21:{W3:[[0,0],[0,7]],W2:[[1,1],[2,6],[4,4],[5,10],[3,9]],L3:[[1,4],[3,3],[6,8],[0,10]],L2:[[0,3],[2,9],[4,7],[7,7],[9,9],[8,10],[2,2]]}};
const SIZES=[15,17,21],LAY={};
function layout(n){
  if(LAY[n])return LAY[n];
  const O=OCTS[n]||OCTS[15];n=OCTS[n]?n:15;
  const BONUS=new Array(n*n).fill('');
  for(const k in O)for(const [r,c] of O[k])for(const [a,b] of [[r,c],[c,r]])for(const y of [a,n-1-a])for(const x of [b,n-1-b])BONUS[y*n+x]=k;
  const h=(n-1)/2,CENTER=h*n+h;BONUS[CENTER]='W2';
  return LAY[n]={N:n,BONUS,CENTER};
}
const sizeOf=board=>Math.round(Math.sqrt(board.length));
// Букв в мешке — по размеру поля: 15×15 — 104 и 2 звёздочки, 17×17 — в 1,25 раза больше, 21×21 — в 1,9 раза
const BAGK={15:1,17:1.25,21:1.9},STARS={15:2,17:3,21:4};

// ---------- словарь: префиксное дерево в типизированных массивах ----------
// узел: буква, первый ребёнок, следующий брат, конец слова
function Dict(text){
  let cap=1<<18,let_=new Uint8Array(cap),kid=new Int32Array(cap).fill(-1),sib=new Int32Array(cap).fill(-1),end=new Uint8Array(cap),n=1;
  const grow=()=>{cap*=2;const a=new Uint8Array(cap);a.set(let_);let_=a;const b=new Int32Array(cap).fill(-1);b.set(kid);kid=b;const c=new Int32Array(cap).fill(-1);c.set(sib);sib=c;const d=new Uint8Array(cap);d.set(end);end=d};
  // слова идут по алфавиту — путь к предыдущему слову держим в стеке
  const path=[0];let prev='',count=0;
  const body=text.replace(/^#[^\n]*\n/,'');
  const re=/([a-o])([а-я]*)/g;let mm;
  while((mm=re.exec(body))){
    const k=mm[1].charCodeAt(0)-97,w=prev.slice(0,k)+mm[2];prev=w;count++;
    path.length=k+1;let v=path[k];
    for(let p=k;p<w.length;p++){
      const L=LI[w[p]];
      // в отсортированном списке новый ребёнок всегда больше прежних: добавляем в конец списка братьев
      let c=kid[v],last=-1;while(c>=0&&let_[c]!==L){last=c;c=sib[c]}
      if(c<0){if(n>=cap)grow();c=n++;let_[c]=L;if(last<0)kid[v]=c;else sib[last]=c}
      v=c;path.push(v);
    }
    end[v]=1;
  }
  this.size=count;
  this.child=(v,L)=>{let c=kid[v];while(c>=0){if(let_[c]===L)return c;c=sib[c]}return-1};
  this.kids=(v,f)=>{for(let c=kid[v];c>=0;c=sib[c])f(let_[c],c)};
  this.isEnd=v=>end[v]===1;
  this.has=w=>{let v=0;for(const ch of w){const L=LI[ch];if(L==null)return false;v=this.child(v,L);if(v<0)return false}return end[v]===1};
}

// ---------- мешок ----------
function newBag(rnd,n){
  n=BAGK[n]?n:15;
  const a=[];for(const k in COUNT){const m=k==='*'?STARS[n]:Math.max(1,Math.round(COUNT[k]*BAGK[n]));for(let i=0;i<m;i++)a.push(k)}
  rnd=rnd||Math.random;
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
const tileVal=t=>t.b?0:VAL[t.l];

// ---------- проверка хода игрока ----------
// board — массив N*N из null или {l,b}; place — [{i,l,b}] новые фишки.
// rules — правила партии {free, no2} (или true — то же, что {free:true}):
//  free — правила Эрудита: за ход можно выложить несколько слов в разных местах поля,
//         каждая группа новых букв должна касаться букв на поле. Без free — все буквы хода в один ряд;
//  no2  — слова из двух букв запрещены.
// Ответ: {ok, err, words:[{w,s}], score, bingo} — words со счётом каждого слова
function evaluate(board,place,dict,rules){
  const free=rules===true||!!(rules&&rules.free),no2=!!(rules&&rules.no2);
  const {N,BONUS,CENTER}=layout(sizeOf(board));
  if(!place.length)return{ok:false,err:'Выложите буквы на поле'};
  const at=new Map(place.map(p=>[p.i,p]));
  if(at.size!==place.length)return{ok:false,err:'Две фишки в одной клетке'};
  for(const p of place)if(board[p.i])return{ok:false,err:'Клетка уже занята'};
  const get=i=>at.get(i)||board[i];
  const empty=board.every(t=>!t);
  if(empty){
    if(!at.has(CENTER))return{ok:false,err:'Первое слово должно пройти через звезду в центре'};
    if(place.length<2)return{ok:false,err:'Первое слово — хотя бы из двух букв'};
  }
  const wordAt=(i,s)=>{ // слово через клетку i в направлении s (1 — вдоль строки, N — по столбцу)
    const lineOk=(a,b)=>s===1?(a/N|0)===(b/N|0):true;
    let a=i;while(true){const b=a-s;if(b<0||!lineOk(a,b)||!get(b))break;a=b}
    const cells=[];let c=a;while(c<N*N&&lineOk(a,c)&&get(c)){cells.push(c);c+=s}
    return cells;
  };
  if(free)return score(freeWords());
  const xs=place.map(p=>p.i%N),ys=place.map(p=>p.i/N|0);
  const row=ys.every(y=>y===ys[0]),col=xs.every(x=>x===xs[0]);
  if(!row&&!col)return{ok:false,err:'Буквы должны стоять в один ряд'};
  // направление основного слова; одна фишка — смотрим, где у неё соседи
  let dir=row&&!col?1:col&&!row?N:0;
  if(!dir){const i=place[0].i,x=i%N;dir=(x>0&&board[i-1])||(x<N-1&&board[i+1])?1:N}
  const step=dir;
  // без пропусков между новыми фишками
  const idx=place.map(p=>p.i).sort((a,b)=>a-b);
  for(let i=idx[0];i<=idx[idx.length-1];i+=step)if(!get(i))return{ok:false,err:'Между буквами не должно быть пустых клеток'};
  const words=[];
  const main=wordAt(idx[0],step);
  if(main.length>=2)words.push(main);
  for(const p of place){const w=wordAt(p.i,step===1?N:1);if(w.length>=2)words.push(w)}
  if(!words.length)return{ok:false,err:'Слово — хотя бы из двух букв'};
  if(!empty&&!words.some(w=>w.some(i=>board[i])))return{ok:false,err:'Слово должно примыкать к буквам на поле'};
  return score(words);
  // правила Эрудита: все слова через новые буквы в обе стороны; каждая новая буква связана
  // (через занятые клетки) с буквами на поле, а в первый ход — со звездой в центре
  function freeWords(){
    const nb=i=>{const x=i%N,r=[];if(x>0)r.push(i-1);if(x<N-1)r.push(i+1);if(i>=N)r.push(i-N);if(i+N<N*N)r.push(i+N);return r};
    const seen=new Set(),q=empty?[CENTER]:board.flatMap((t,i)=>t?[i]:[]);q.forEach(i=>seen.add(i));
    while(q.length){const i=q.pop();for(const j of nb(i))if(!seen.has(j)&&get(j)){seen.add(j);q.push(j)}}
    const lost=place.filter(p=>!seen.has(p.i));
    if(lost.length)return{ok:false,err:empty?'Все буквы первого хода должны быть связаны со звездой в центре':(lost.length>1?'Буквы ':'Буква ')+lost.map(p=>p.l.toUpperCase()).join(', ')+(lost.length>1?' не касаются':' не касается')+' слов на поле'};
    const words=[],keys=new Set();
    for(const p of place)for(const s of [1,N]){const w=wordAt(p.i,s);if(w.length<2)continue;const k=w[0]+':'+s;if(!keys.has(k)){keys.add(k);words.push(w)}}
    return words;
  }
  function score(words){
    if(!Array.isArray(words))return words;
    const res=[],bad=[];let total=0;
    for(const cells of words){
      const w=cells.map(i=>get(i).l).join('');
      if(!dict.has(w))bad.push(w);
      let s=0,mul=1;
      for(const i of cells){
        const t=get(i);let v=tileVal(t);
        if(at.has(i)){const B=BONUS[i];if(B==='L2')v*=2;else if(B==='L3')v*=3;else if(B==='W2')mul*=2;else if(B==='W3')mul*=3}
        s+=v;
      }
      res.push({w,s:s*mul,cells});total+=s*mul;
    }
    const bingo=place.length===C;if(bingo)total+=BINGO;
    const two=no2?res.filter(r=>r.w.length===2):[];
    if(two.length)return{ok:false,err:'В этой партии слова из 2 букв запрещены: '+two.map(r=>r.w.toUpperCase()).join(', '),words:res,score:total};
    if(bad.length)return{ok:false,err:'Нет в словаре: '+bad.map(w=>w.toUpperCase()).join(', '),bad,words:res,score:total};
    return{ok:true,words:res,score:total,bingo};
  }
}

// ---------- бот: все возможные ходы (алгоритм с «якорями» и проверкой поперечных слов) ----------
// rack — массив букв, '*' — звёздочка. rules.no2 — без слов из двух букв.
// Ответ — список ходов {place:[{i,l,b}], score, words}
function allMoves(board,rack,dict,limit,rules){
  const no2={no2:!!(rules&&rules.no2)}; // бот кладёт буквы в один ряд — такой ход годится и по правилам Эрудита
  const {N,CENTER}=layout(sizeOf(board));
  const out=[],seen=new Set();
  const empty=board.every(t=>!t);
  const cnt=new Array(33).fill(0);for(const r of rack)cnt[r==='*'?32:LI[r]]++;
  for(const horiz of [true,false]){
    // работаем со строками: pos(r,c) — индекс клетки
    const pos=horiz?(r,c)=>r*N+c:(r,c)=>c*N+r;
    const at=(r,c)=>r<0||c<0||r>=N||c>=N?null:board[pos(r,c)];
    // поперечные проверки: какие буквы можно поставить в пустую клетку, чтобы слово поперёк существовало
    const cross=new Array(N*N),crossOn=new Uint8Array(N*N);
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){
      const k=r*N+c;if(at(r,c)){cross[k]=0;continue}
      if(!at(r-1,c)&&!at(r+1,c)){cross[k]=-1;continue} // любые
      crossOn[k]=1;
      let a=r;while(at(a-1,c))a--;
      let pre=0;for(let y=a;y<r;y++){pre=dict.child(pre,LI[at(y,c).l]);if(pre<0)break}
      let mask=0;
      if(pre>=0)dict.kids(pre,(L,v)=>{let u=v;for(let y=r+1;u>=0&&at(y,c);y++)u=dict.child(u,LI[at(y,c).l]);if(u>=0&&dict.isEnd(u))mask|=1<<L});
      cross[k]=mask;
    }
    const allow=(r,c,L)=>{const m=cross[r*N+c];return m===-1||(m>>>L&1)===1};
    const anchor=(r,c)=>!at(r,c)&&(empty?pos(r,c)===CENTER:!!(at(r-1,c)||at(r+1,c)||at(r,c-1)||at(r,c+1)));
    const cur=[]; // выложенные фишки: [{r,c,L,b}]
    const record=()=>{
      if(!cur.length)return;
      if(empty&&cur.length<2)return;
      const place=cur.map(t=>({i:pos(t.r,t.c),l:ABC[t.L],b:t.b?1:0}));
      const key=place.map(p=>p.i+p.l+p.b).sort().join();
      if(seen.has(key))return;seen.add(key);
      const e=evaluate(board,place,dict,no2);
      if(e.ok)out.push({place,score:e.score,words:e.words});
    };
    const tryLetter=(r,c,L,next)=>{ // поставить букву L из руки (обычную или звёздочку)
      if(cnt[L]>0){cnt[L]--;cur.push({r,c,L,b:0});next();cur.pop();cnt[L]++}
      if(cnt[32]>0){cnt[32]--;cur.push({r,c,L,b:1});next();cur.pop();cnt[32]++}
    };
    const extendRight=(r,c,node,anchored)=>{
      if(out.length>=limit)return;
      if(c<N&&at(r,c)){const v=dict.child(node,LI[at(r,c).l]);if(v>=0)extendRight(r,c+1,v,anchored);return}
      if(anchored&&dict.isEnd(node))record();
      if(c>=N)return;
      dict.kids(node,(L,v)=>{
        if(!allow(r,c,L))return;
        if(cnt[L]>0||cnt[32]>0)tryLetter(r,c,L,()=>extendRight(r,c+1,v,true));
      });
    };
    // левая часть слова (до якоря) — буквы из руки в свободных клетках, где нет поперечных слов
    const leftPart=[];
    const takeLeft=(L,next)=>{
      if(cnt[L]>0){cnt[L]--;leftPart.push({L,b:0});next();leftPart.pop();cnt[L]++}
      if(cnt[32]>0){cnt[32]--;leftPart.push({L,b:1});next();leftPart.pop();cnt[32]++}
    };
    const fromAnchor=(r,c,node)=>{ // левая часть стоит в клетках c-k … c-1
      const k=leftPart.length;
      for(let j=0;j<k;j++)cur.push({r,c:c-k+j,L:leftPart[j].L,b:leftPart[j].b});
      extendRight(r,c,node,false);
      cur.length-=k;
    };
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){
      if(!anchor(r,c))continue;
      if(c>0&&at(r,c-1)){ // слева уже есть буквы — они начало слова
        let a=c-1;while(a>0&&at(r,a-1))a--;
        let v=0;for(let x=a;x<c&&v>=0;x++)v=dict.child(v,LI[at(r,x).l]);
        if(v>=0)extendRight(r,c,v,false);
        continue;
      }
      let lim=0;for(let x=c-1;x>=0&&!at(r,x)&&!anchor(r,x)&&lim<C-1;x--)lim++;
      const left=node=>{
        fromAnchor(r,c,node);
        if(leftPart.length>=lim)return;
        dict.kids(node,(L,v)=>{if(cnt[L]>0||cnt[32]>0)takeLeft(L,()=>left(v))});
      };
      left(0);
    }
  }
  return out;
}

// level: 1 — новичок, 2 — знаток, 4 — мастер. rnd — генератор случайных чисел. rules — как у allMoves.
function botMove(board,rack,dict,level,rnd,rules){
  rnd=rnd||Math.random;
  let moves=allMoves(board,rack,dict,level===4?200000:60000,rules);
  if(!moves.length)return null;
  moves.sort((a,b)=>b.score-a.score);
  const best=moves[0].score;
  if(level===4){
    // из лучших по очкам — тот, что тратит меньше звёздочек
    const top=moves.filter(m=>m.score===best);
    top.sort((a,b)=>a.place.filter(p=>p.b).length-b.place.filter(p=>p.b).length);
    return top[0];
  }
  if(level===2){
    // крепкий середняк: ходы на 55–85% от лучшего, звёздочки бережёт
    let pool=moves.filter(m=>m.score>=best*.55&&m.score<=best*.85&&!m.place.some(p=>p.b));
    if(!pool.length)pool=moves.slice(0,Math.max(1,moves.length>>2));
    return pool[Math.floor(rnd()*pool.length)];
  }
  // новичок: короткие слова (до 5 букв), не больше половины лучшего счёта
  let pool=moves.filter(m=>m.words[0].w.length<=5&&m.score<=Math.max(8,best*.5)&&!m.place.some(p=>p.b));
  if(!pool.length)pool=moves.slice(Math.floor(moves.length/2));
  return pool[Math.floor(rnd()*pool.length)];
}

const api={C,ABC,COUNT,VAL,BINGO,SIZES,layout,sizeOf,Dict,newBag,tileVal,evaluate,allMoves,botMove};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BUKVO=api;
})(this);
