// Общая часть пасьянсов: игроки, статистика, отправка в Supabase, окна и вид карт.
// Подключается до скрипта конкретной игры (index.html — «Паук», freecell.html — FreeCell).

// Подключение к Supabase: адрес проекта и публичный ключ (publishable / anon).
const SUPA={url:'https://wfqnlssvxtpenboyuiqb.supabase.co',key:'sb_publishable_RXr0_ubNcTTry2xy-PUmmQ_72w5QWUe'};

const GAMES={spider:{page:'./',name:'Паук'},freecell:{page:'freecell.html',name:'FreeCell'}};
const SAVEKEYS={spider:'spider-save-v1',freecell:'freecell-save-v1'};
const PKEY='spider-players-v1',GKEY='spider-games-v1',QKEY='spider-queue-v1',LASTKEY='solitaire-last';
const LV={1:'1 масть',2:'2 масти',4:'4 масти'};
const VARIANTS=[
  {k:'spider:4',game:'spider',suits:4,label:'Паук · 4 масти',short:'Паук 4'},
  {k:'spider:2',game:'spider',suits:2,label:'Паук · 2 масти',short:'Паук 2'},
  {k:'spider:1',game:'spider',suits:1,label:'Паук · 1 масть',short:'Паук 1'},
  {k:'freecell:4',game:'freecell',suits:4,label:'FreeCell',short:'FreeCell'}
];
const $=id=>document.getElementById(id);

function lsGet(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(_){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}
function uid(){if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return`${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`}
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function plural(n,a,b,c){const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c}
function fmt(s){const h=s/3600|0,m=(s/60|0)%60,x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`}
function dt(v){const d=new Date(v);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+', '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}

// ---------- карты ----------
const SP=['M50 4C36 28 6 40 6 64c0 15 11 25 24 25 8 0 14-4 17-9-1 9-5 15-12 18h30c-7-3-11-9-12-18 3 5 9 9 17 9 13 0 24-10 24-25C94 40 64 28 50 4z',
'M50 94C21 70 4 54 4 32 4 17 15 6 29 6c9 0 17 5 21 13 4-8 12-13 21-13 14 0 25 11 25 26 0 22-17 38-46 62z',
'M50 5a21 21 0 0 0-18 32A21 21 0 1 0 45 71c-1 10-5 16-13 21h36c-8-5-12-11-13-21a21 21 0 1 0 13-34A21 21 0 0 0 50 5z',
'M50 3 89 50 50 97 11 50z'];
const SU=SP.map(d=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`);
const RK=['','Т','2','3','4','5','6','7','8','9','10','В','Д','К'];
function cardEl(cd){
  const el=document.createElement('div'),court=cd.r>10;
  el.className='cd'+(cd.s%2?' r':'');
  el.dataset.id=cd.id;
  el.innerHTML=`<div class="f${court?' c':''}"><span class="tl">${RK[cd.r]}</span><span class="tr">${SU[cd.s]}</span><em>${court?RK[cd.r]:SU[cd.s]}</em></div>`;
  return el;
}
function webPattern(){
  const cx=50,cy=70,N=12;let p='';
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2;p+=`M${cx} ${cy}L${(cx+Math.cos(a)*95).toFixed(1)} ${(cy+Math.sin(a)*95).toFixed(1)}`}
  for(let r=7;r<95;r+=8){for(let i=0;i<N;i++){
    const a1=i/N*Math.PI*2,a2=(i+1)/N*Math.PI*2,am=(a1+a2)/2,rm=r*.86;
    p+=`M${(cx+Math.cos(a1)*r).toFixed(1)} ${(cy+Math.sin(a1)*r).toFixed(1)}Q${(cx+Math.cos(am)*rm).toFixed(1)} ${(cy+Math.sin(am)*rm).toFixed(1)} ${(cx+Math.cos(a2)*r).toFixed(1)} ${(cy+Math.sin(a2)*r).toFixed(1)}`}}
  const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 140' preserveAspectRatio='xMidYMid slice'><path d='${p}' fill='none' stroke='#f3e9dc' stroke-opacity='.4' stroke-width='.8'/><ellipse cx='50' cy='73' rx='3.6' ry='4.6' fill='#f3e9dc' fill-opacity='.75'/><circle cx='50' cy='66.5' r='2.4' fill='#f3e9dc' fill-opacity='.75'/></svg>`;
  document.documentElement.style.setProperty('--web',`url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
}

// ---------- игроки ----------
let P=lsGet(PKEY,{list:[],cur:null});
if(!P||!Array.isArray(P.list))P={list:[],cur:null};
if(P.cur&&!P.list.some(p=>p.id===P.cur))P.cur=P.list.length?P.list[0].id:null;
function curP(){return P.list.find(p=>p.id===P.cur)}
function saveKey(game){const k=SAVEKEYS[game];return P.cur?k+':'+P.cur:k}
function addPlayer(name){
  name=name.trim().replace(/\s+/g,' ').slice(0,30);
  if(!name){toast('Введите имя');return null}
  if(P.list.some(p=>p.name.toLowerCase()===name.toLowerCase())){toast('Такой игрок уже есть');return null}
  const p={id:uid(),name};P.list.push(p);lsSet(PKEY,P);
  queue('players',{id:p.id,name:p.name});
  return p;
}

// ---------- статистика ----------
// g: {id, player_id, game, suits, won, score, moves, seconds}
function recordGame(g){
  if(!g.player_id||!g.moves)return;
  g.finished_at=new Date().toISOString();
  const all=lsGet(GKEY,[]);all.push(g);if(all.length>3000)all.splice(0,all.length-3000);lsSet(GKEY,all);
  queue('games',g);
}
function games(pid){return lsGet(GKEY,[]).filter(g=>g.player_id===pid)}
const vkey=g=>(g.game||'spider')+':'+g.suits;
// Рекорд: в «Пауке» — лучший счёт, во FreeCell — меньше всего ходов
function summary(list){
  const o={};
  for(const v of VARIANTS){
    const a=list.filter(g=>vkey(g)===v.k),w=a.filter(g=>g.won);
    o[v.k]={games:a.length,wins:w.length,
      best:!w.length?null:v.game==='freecell'?Math.min(...w.map(g=>g.moves)):Math.max(...w.map(g=>g.score)),
      time:w.length?Math.min(...w.map(g=>g.seconds)):null};
  }
  return o;
}

// ---------- Supabase ----------
function queue(t,row){const q=lsGet(QKEY,{players:[],games:[]});q[t].push(row);lsSet(QKEY,q);sync()}
function pending(){return lsGet(QKEY,{players:[],games:[]}).games.length}
function api(path,opt){
  opt=opt||{};
  const h=Object.assign({apikey:SUPA.key},opt.headers||{});
  if(SUPA.key.startsWith('eyJ'))h.Authorization='Bearer '+SUPA.key;
  return fetch(SUPA.url.replace(/\/+$/,'')+'/rest/v1/'+path,Object.assign({},opt,{headers:h})).then(async r=>{
    if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;try{e.code=(await r.json()).code}catch(_){}throw e}
    return opt.method==='POST'?null:r.json();
  });
}
const post=(t,rows)=>api(t+'?on_conflict=id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify(rows)});
// Запись выбрасывается, только если она сама испорчена (нарушает проверки таблицы).
// Любая другая ошибка — запись остаётся в очереди до следующей попытки.
const broken=e=>['23514','22P02','23502','22001','22003'].includes(e.code);
let syncing=false;
async function sync(){
  if(!SUPA.url||!SUPA.key||syncing)return;
  syncing=true;
  try{
    for(const t of ['players','games']){
      const rows=lsGet(QKEY,{players:[],games:[]})[t];
      if(!rows.length)continue;
      let done=rows.map(r=>r.id);
      try{await post(t,rows)}
      catch(e){
        if(e.status!==400&&e.status!==409)throw e;
        done=[];
        for(const r of rows){try{await post(t,[r]);done.push(r.id)}catch(e2){if(broken(e2))done.push(r.id);else throw e2}}
      }
      const q=lsGet(QKEY,{players:[],games:[]}),ids=new Set(done);
      q[t]=q[t].filter(r=>!ids.has(r.id));lsSet(QKEY,q);
    }
  }catch(_){}
  syncing=false;
}

// ---------- окна ----------
let HK=null,toastT=0;
function toast(m){const t=$('toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2300)}
const icons=g=>g.split('').map(i=>`<i class="${i%2?'rd':''}">${SU[i]}</i>`).join('');

function mountUI(hooks){
  HK=hooks;
  document.body.insertAdjacentHTML('beforeend',`
<div id="toast" role="status" aria-live="polite"></div>
<div id="dlg" class="ov" hidden>
  <div class="box wide" role="dialog" aria-modal="true" aria-labelledby="dT">
    <h2 id="dT">Новая партия</h2>
    <p id="dP">Выберите игру.</p>
    <div class="grp"><h4>Паук</h4><div class="lv">
      <button data-g="spider" data-s="1"><b>${icons('0')}</b><span>1 масть</span><small></small></button>
      <button data-g="spider" data-s="2"><b>${icons('01')}</b><span>2 масти</span><small></small></button>
      <button data-g="spider" data-s="4"><b>${icons('0123')}</b><span>4 масти</span><small></small></button>
    </div></div>
    <div class="grp"><h4>FreeCell</h4><div class="lv one">
      <button data-g="freecell" data-s="4"><b>${icons('0123')}</b><span>Новая раздача</span><small></small></button>
    </div></div>
    <button id="dOther" hidden></button>
    <button id="dClose">Продолжить текущую</button>
  </div>
</div>
<div id="pnl" class="ov" hidden>
  <div class="box wide" role="dialog" aria-modal="true" aria-label="Игроки и статистика">
    <div class="tabs"><button data-t="pl">Игроки</button><button data-t="me">Статистика</button><button data-t="top">Рекорды</button></div>
    <section id="tpl">
      <div id="plList" class="pl"></div>
      <form id="plAdd" class="add"><input id="plName" maxlength="30" placeholder="Имя нового игрока" autocomplete="off" aria-label="Имя нового игрока"><button>Добавить</button></form>
    </section>
    <section id="tme" hidden>
      <h3 id="meName"></h3>
      <div class="scroll"><table id="meTab"></table></div>
      <h4>Последние партии</h4>
      <ol id="meLast" class="last"></ol>
    </section>
    <section id="ttop" hidden>
      <div class="seg" id="topSeg">${VARIANTS.map(v=>`<button data-k="${v.k}">${v.short}</button>`).join('')}</div>
      <p id="topNote" class="note"></p>
      <div class="scroll"><table id="topTab"></table></div>
    </section>
    <button id="pClose">Закрыть</button>
  </div>
</div>
<div id="hello" class="ov" hidden>
  <form id="helloF" class="box" role="dialog" aria-modal="true" aria-labelledby="hT">
    <h2 id="hT">Кто играет?</h2>
    <p>Имя нужно для статистики и общей таблицы рекордов. Других игроков можно добавить потом, нажав на имя вверху.</p>
    <input id="helloName" maxlength="30" placeholder="Имя" autocomplete="off" aria-label="Имя игрока">
    <button id="bHello">Играть</button>
  </form>
</div>`);

  $('bPl').onclick=()=>openPnl('pl');
  $('pClose').onclick=closePnl;
  $('pnl').addEventListener('click',e=>{if(e.target.id==='pnl')closePnl()});
  document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;drawPnl()});
  document.querySelectorAll('#topSeg button').forEach(b=>b.onclick=()=>{topK=b.dataset.k;drawTop()});
  $('plList').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.id!==P.cur){HK.save();P.cur=b.dataset.id;lsSet(PKEY,P);$('dlg').hidden=true;HK.reload();toast('Играет '+curP().name)}
    closePnl();
  });
  $('plAdd').addEventListener('submit',e=>{
    e.preventDefault();
    const p=addPlayer($('plName').value);if(!p)return;
    $('plName').value='';HK.save();P.cur=p.id;lsSet(PKEY,P);$('dlg').hidden=true;HK.reload();closePnl();toast('Играет '+p.name);
  });
  $('helloF').addEventListener('submit',e=>{
    e.preventDefault();
    const p=addPlayer($('helloName').value);if(!p)return;
    P.cur=p.id;lsSet(PKEY,P);
    HK.adopt(p.id);
    $('hello').hidden=true;updChip();
  });
  $('dClose').onclick=closeDlg;
  $('dlg').addEventListener('click',e=>{if(e.target.id==='dlg'&&!$('dClose').hidden)closeDlg()});
  document.querySelectorAll('#dlg .lv button').forEach(b=>b.onclick=()=>{
    const g=b.dataset.g,s=+b.dataset.s;
    closeDlg();
    if(g===HK.game)HK.newGame(s);else go(g,s);
  });
  $('dOther').onclick=()=>go(other());

  lsSet(LASTKEY,HK.game);
  if(!P.list.length)$('hello').hidden=false;
  updChip();
  sync();
  addEventListener('online',sync);
  setInterval(sync,60000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)HK.save()});
}
function updChip(){const cp=curP();$('bPl').textContent=cp?cp.name:'Игрок'}
const other=()=>HK.game==='spider'?'freecell':'spider';
// Перейти к другой игре; с suits — сразу новая партия
function go(game,suits){
  HK.save();lsSet(LASTKEY,game);
  location.href=GAMES[game].page+(suits?'#new-'+suits:'');
}
// Если страницу открыли с #new-N — начать новую партию
function takeNewHash(){
  const m=location.hash.match(/^#new-(\d)$/);
  if(m)history.replaceState(null,'',location.pathname+location.search);
  return m?+m[1]:0;
}
function hasSaved(game){const sv=lsGet(saveKey(game),null);return!!(sv&&sv.S&&!sv.S.won&&sv.S.moves>0)}

// opts: {won, text, current}
function openDlg(opts){
  const st=summary(games(P.cur)),d=$('dlg');
  d.hidden=false;d.classList.toggle('win',!!opts.won);
  $('dT').textContent=opts.won?'Победа!':'Новая партия';
  $('dP').textContent=opts.won?opts.text:'Выберите игру.';
  $('dClose').hidden=!!opts.won;
  const o=other();
  $('dOther').hidden=!hasSaved(o);
  $('dOther').textContent=`Вернуться к партии в ${o==='spider'?'«Пауке»':'FreeCell'}`;
  document.querySelectorAll('#dlg .lv button').forEach(b=>{
    const k=b.dataset.g+':'+b.dataset.s,r=st[k];
    b.classList.toggle('sel',k===opts.current);
    b.querySelector('small').textContent=!r.wins?'побед пока нет':
      b.dataset.g==='freecell'?`побед ${r.wins} · рекорд ${r.best} ${plural(r.best,'ход','хода','ходов')}`:`побед ${r.wins} · рекорд ${r.best}`;
  });
}
function closeDlg(){$('dlg').hidden=true}

// Клавиши: true — если открыто окно и игре их обрабатывать не надо
function overlayKey(e){
  if(e.target.closest&&e.target.closest('input'))return true;
  if(!$('pnl').hidden){if(e.key==='Escape')closePnl();return true}
  if(!$('hello').hidden)return true;
  if(!$('dlg').hidden){if(e.key==='Escape'&&!$('dClose').hidden)closeDlg();return true}
  return false;
}

// ---------- панель игроков и статистики ----------
let tab='pl',topK='spider:4';
function openPnl(t){tab=t||tab;topK=HK.variant();$('pnl').hidden=false;drawPnl()}
function closePnl(){$('pnl').hidden=true}
function drawPnl(){
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
  ['pl','me','top'].forEach(t=>{$('t'+t).hidden=t!==tab});
  if(tab==='pl')drawPlayers();else if(tab==='me')drawMe();else drawTop();
}
function drawPlayers(){
  const all=lsGet(GKEY,[]);
  $('plList').innerHTML=P.list.map(p=>{const n=all.filter(g=>g.player_id===p.id).length;
    return`<button data-id="${esc(p.id)}" class="${p.id===P.cur?'on':''}"><span>${esc(p.name)}</span><small>${p.id===P.cur?'играет · ':''}${n} ${plural(n,'партия','партии','партий')}</small></button>`}).join('');
}
const rec=(v,b)=>b==null?'—':v.game==='freecell'?`${b} <small>${plural(b,'ход','хода','ходов')}</small>`:b;
function drawMe(){
  const p=curP(),list=games(P.cur),s=summary(list);
  $('meName').textContent=p?p.name:'';
  $('meTab').innerHTML='<tr><th>Игра</th><th>Партий</th><th>Побед</th><th>Рекорд</th><th>Время</th></tr>'+VARIANTS.map(v=>{const r=s[v.k];
    return`<tr><td>${v.short}</td><td>${r.games}</td><td>${r.wins}${r.games?` <small>${Math.round(r.wins/r.games*100)}%</small>`:''}</td><td>${rec(v,r.best)}</td><td>${r.time!=null?fmt(r.time):'—'}</td></tr>`}).join('');
  const last=list.slice(-10).reverse();
  $('meLast').innerHTML=last.length?last.map(g=>{const v=VARIANTS.find(x=>x.k===vkey(g))||VARIANTS[0];
    return`<li><span>${dt(g.finished_at)} · ${v.label}</span><span>${g.won?(v.game==='freecell'?`победа, ${g.moves} ${plural(g.moves,'ход','хода','ходов')}`:'победа, '+g.score):'не доиграна'} · ${fmt(g.seconds)}</span></li>`}).join(''):'<li><span>Пока нет законченных партий</span></li>';
}
async function drawTop(){
  const k=topK,v=VARIANTS.find(x=>x.k===k),mine=new Set(P.list.map(p=>p.id)),fc=v.game==='freecell';
  document.querySelectorAll('#topSeg button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
  const local=()=>{const all=lsGet(GKEY,[]);return P.list.map(p=>{const r=summary(all.filter(g=>g.player_id===p.id))[k];
    return{player_id:p.id,name:p.name,games:r.games,wins:r.wins,best_score:r.best,best_moves:r.best,best_time:r.time}}).filter(r=>r.games)};
  const num=x=>x==null?null:Number(x);
  const draw=(rows,note)=>{
    rows=rows.map(r=>({player_id:r.player_id,name:r.name,games:num(r.games)||0,wins:num(r.wins)||0,best:num(fc?r.best_moves:r.best_score),time:num(r.best_time)}))
      .sort(fc?(a,b)=>(a.best??1e9)-(b.best??1e9)||(a.time??1e9)-(b.time??1e9):(a,b)=>(b.best??-1e9)-(a.best??-1e9)||b.wins-a.wins);
    $('topNote').textContent=note;
    $('topTab').innerHTML=`<tr><th>#</th><th class="l">Игрок</th><th>Победы</th><th>${fc?'Ходов':'Рекорд'}</th><th>Время</th></tr>`+(rows.length?rows.map((r,i)=>
      `<tr class="${mine.has(r.player_id)?'mine':''}"><td>${i+1}</td><td class="l">${esc(r.name)}</td><td>${r.wins} из ${r.games}</td><td>${r.best??'—'}</td><td>${r.time!=null?fmt(r.time):'—'}</td></tr>`).join(''):'<tr><td colspan="5" class="l">Здесь ещё никто не доиграл партию</td></tr>');
  };
  if(!SUPA.url||!SUPA.key){draw(local(),'Общая таблица не подключена — показаны игроки этого телефона.');return}
  draw(local(),'Загружаю общую таблицу…');
  try{
    await sync();
    const order=fc?'best_moves.asc.nullslast,best_time.asc.nullslast':'best_score.desc.nullslast,wins.desc';
    const rows=await api(`stats?select=player_id,name,games,wins,best_score,best_moves,best_time&game=eq.${v.game}&suits=eq.${v.suits}&order=${order}&limit=50`);
    if(topK!==k||$('pnl').hidden||tab!=='top')return;
    const w=pending();
    draw(rows,'Игроки со всех устройств.'+(w?` Ещё ${w} ${plural(w,'партия','партии','партий')} с этого телефона ждут отправки.`:''));
  }catch(e){
    if(topK!==k||tab!=='top')return;
    draw(local(),e.status===400?'Таблицы в Supabase устарели — нужно ещё раз выполнить supabase.sql. Пока показаны игроки этого телефона.':'Нет связи с сервером — показаны игроки этого телефона.');
  }
}
