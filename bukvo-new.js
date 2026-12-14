// «Буквоград»: экран «Новая партия» — соперник (бот какого уровня или друзья по сети), поле, правила.
// Один и тот же экран открывают главная и страница игры. Подключается после common.js, bukvo-engine.js
// и bukvo-net.js. Последний выбор запоминается.
//   BNEW.open({w, onBot(level), onNet(id), onClose()}) — показать экран; w — 'bot' или 'fr' (иначе — как в прошлый раз).
//   Партию с ботом создаёт страница игры (onBot), сетевую — этот экран (onNet получает номер созданной партии).
const BNEW=(()=>{
const B=BUKVO,NEWKEY='bukvograd-new',SZKEY='bukvograd-size',LVKEY='bukvograd-level';
const prefs=()=>Object.assign({w:'bot',no2:false,fr:[]},lsGet(NEWKEY,{}));
const setPref=o=>lsSet(NEWKEY,Object.assign(prefs(),o));
const curSize=()=>B.SIZES.includes(lsGet(SZKEY,15))?lsGet(SZKEY,15):15;
const botLevel=()=>BK[lsGet(LVKEY,2)]?lsGet(LVKEY,2):2;
// Новое состояние партии на n игроков. free — правила Эрудита (несколько слов за ход), no2 — без слов из двух букв
function fresh(n,size,no2){
  const bag=B.newBag(undefined,size);
  return Object.assign({size,board:new Array(size*size).fill(null),bag,racks:Array.from({length:n},()=>bag.splice(0,B.C)),score:new Array(n).fill(0),mv:new Array(n).fill(0),
    turn:0,passes:0,over:false,log:[],last:[],free:1},no2?{no2:1}:{});
}

document.head.insertAdjacentHTML('beforeend',`<style>
#nDlg .szs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 12px}
#nDlg .szs.two{grid-template-columns:repeat(2,minmax(0,1fr))}
#nDlg .szs[hidden]{display:none}
#nDlg .szs button{min-height:40px;padding:0 4px;font-size:15px}
#nDlg .szs button.on,#fList button.on{border-color:var(--acc);background:var(--accs);box-shadow:0 0 0 1px var(--acc)}
#nLv button small{display:block;color:var(--mute);font-size:12px;letter-spacing:1px}
#nFr p{margin:0 0 4px;color:var(--mute);font-size:14px}
#fList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0 14px;max-height:45vh;overflow:auto}
#fList button{min-height:46px;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#nDlg .chk{display:flex;align-items:center;gap:10px;min-height:44px;margin:0 0 12px;font-size:16px;cursor:pointer}
#nDlg .chk input{width:22px;height:22px;margin:0;accent-color:var(--acc)}
#nWarn{margin:0 0 10px;font-size:14px;color:#ffb3bd;line-height:1.35}
#nGo{width:100%}
</style>`);
document.body.insertAdjacentHTML('beforeend',`<div id="nDlg" class="ov" hidden>
  <div class="box wide" role="dialog" aria-modal="true" aria-labelledby="nT">
    <button class="x" id="nX" aria-label="Закрыть">×</button>
    <h2 id="nT">Новая партия</h2>
    <h4>Соперник</h4>
    <div class="szs two" id="nWho"><button data-w="bot">Бот</button><button data-w="fr">Друзья по сети</button></div>
    <div class="szs" id="nLv"></div>
    <div id="nFr" hidden><p id="fP"></p><div id="fList"></div></div>
    <h4>Поле</h4>
    <div class="szs" id="nSz"></div>
    <label class="chk"><input type="checkbox" id="nNo2"><span>Без слов из 2 букв</span></label>
    <p id="nWarn" hidden></p>
    <button id="nGo" class="go">Начать</button>
  </div>
</div>`);

let pick=new Map(),frList=null,ACT=[],goArm=0,cb={}; // ACT — мои начатые сетевые партии
function open(o){
  cb=o||{};
  if(cb.w)setPref({w:cb.w});
  $('nDlg').hidden=false;
  $('nSz').innerHTML=B.SIZES.map(n=>`<button data-n="${n}" class="${n===curSize()?'on':''}">${n}×${n}</button>`).join('');
  $('nNo2').checked=!!prefs().no2;
  $('nLv').innerHTML=[1,2,4].map(n=>`<button data-s="${n}" class="${n===botLevel()?'on':''}">${BK[n]}<small>${'★'.repeat(n===4?3:n)}</small></button>`).join('');
  showWho(prefs().w);
}
function close(){if($('nDlg').hidden)return;$('nDlg').hidden=true;if(cb.onClose)cb.onClose()}
function showWho(w){
  setPref({w});
  $('nWho').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.w===w));
  $('nLv').hidden=w!=='bot';$('nFr').hidden=w!=='fr';
  if(w==='fr')loadFriends();
  goText();
}
// Начатая (и не доигранная) партия с ботом: новая заменит её, и она засчитается как поражение
function botSaved(){const sv=lsGet(saveKey('bukvograd'),null),s=sv&&sv.S;return s&&!s.over&&!s.rec&&Array.isArray(s.mv)&&s.mv[0]>0&&Array.isArray(s.score)?s:null}
// Новая партия с тем же составом, что у начатой, заменяет её — об этом предупреждаем
const newKeys=()=>[BNET.key(),...[...pick.values()].map(p=>nameKey(p.name))];
const clash=()=>prefs().w==='fr'&&pick.size?ACT.filter(r=>BNET.same(r.keys,newKeys())):[];
function goText(){
  const fr=prefs().w==='fr',c=clash();goArm=0;
  $('nGo').disabled=fr&&!pick.size;
  $('nGo').textContent=!fr?`Начать: бот-${BK[botLevel()].toLowerCase()}`:pick.size?`Начать: вы и ${[...pick.values()].map(x=>x.name).join(', ')}`:'Выберите соперников';
  const bs=!fr&&botSaved();
  $('nWarn').hidden=!c.length&&!bs;
  if(bs)$('nWarn').textContent=`Начатая партия с ботом (бот-${(BK[bs.n]||'').toLowerCase()}: вы ${bs.score[0]}, бот ${bs.score[1]}) будет засчитана как поражение.`;
  if(c.length){const r=c[0],me=r.keys.indexOf(BNET.key()),moved=(r.mv||[]).some(x=>x>0);
    $('nWarn').textContent=`С этими соперниками уже идёт партия (${(r.score||[]).map((v,j)=>(j===me?'вы ':r.names[j]+' ')+v).join(', ')}). `+
      (moved?'Новая её завершит — вам засчитается поражение.':'Новая её заменит; ходов там не было — в статистику она не пойдёт.')}
}
// соперники — из общего списка игроков
async function loadFriends(){
  const me=curP();
  if(!me){$('fP').textContent='Сначала введите своё имя.';$('fList').innerHTML='';return}
  if(!frList){$('fList').innerHTML='';$('fP').textContent='Загружаю список игроков…'}
  let all;
  try{await sync();all=[...(await serverPlayers(0,true)).values()];ACT=(await BNET.mine(50)).filter(r=>!r.over)}
  catch(_){if(!frList){$('fP').textContent='Нет связи с сервером. Для игры с друзьями нужен интернет.'}return}
  const mine=BNET.key(me);
  frList=all.filter(p=>nameKey(p.name)!==mine).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  // в прошлый раз выбранные — снова отмечены
  const was=prefs().fr;pick=new Map(frList.filter(p=>was.includes(p.id)).slice(0,3).map(p=>[p.id,p]));
  if($('nDlg').hidden||prefs().w!=='fr')return;
  $('fP').textContent=frList.length?'Выберите от одного до трёх соперников. Первый ход — ваш.':'Других игроков пока нет. Пусть друг откроет игру у себя на телефоне и введёт своё имя — он появится в этом списке.';
  $('fList').innerHTML=frList.map((p,k)=>`<button data-k="${k}" class="${pick.has(p.id)?'on':''}">${esc(p.name)}</button>`).join('');
  goText();
}
$('nX').onclick=close;
$('nDlg').addEventListener('click',e=>{if(e.target.id==='nDlg')close()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('nDlg').hidden){e.stopImmediatePropagation();close()}},true);
$('nWho').onclick=e=>{const b=e.target.closest('button');if(b)showWho(b.dataset.w)};
$('nLv').onclick=e=>{const b=e.target.closest('button');if(!b)return;lsSet(LVKEY,+b.dataset.s);$('nLv').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));goText()};
$('nSz').onclick=e=>{const b=e.target.closest('button');if(!b)return;lsSet(SZKEY,+b.dataset.n);$('nSz').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
$('nNo2').onchange=()=>setPref({no2:$('nNo2').checked});
$('fList').onclick=e=>{const b=e.target.closest('button');if(!b||!frList)return;const p=frList[+b.dataset.k];
  if(pick.has(p.id))pick.delete(p.id);else{if(pick.size>=3){toast('Не больше трёх соперников');return}pick.set(p.id,p)}
  b.classList.toggle('on',pick.has(p.id));setPref({fr:[...pick.keys()]});goText()};
$('nGo').onclick=async()=>{
  if(prefs().w==='bot'){
    if(botSaved()&&Date.now()-goArm>3000){goArm=Date.now();$('nGo').textContent='Нажмите ещё раз — начать новую';return}
    goArm=0;$('nDlg').hidden=true;cb.onBot(botLevel());return;
  }
  const me=curP();if(!me||!pick.size)return;
  const c=clash();
  if(c.length&&Date.now()-goArm>3000){goArm=Date.now();$('nGo').textContent='Нажмите ещё раз — начать новую';return}
  goArm=0;$('nGo').disabled=true;
  // сначала завершаем партию с тем же составом; не вышло — новую не создаём
  for(const r of c){
    try{const done=await BNET.close(r.id,BNET.key());if(done)BNET.record(done)}
    catch(_){goText();toast('Нет связи — старую партию не удалось завершить, новая не создана');return}
  }
  ACT=ACT.filter(r=>!c.includes(r));
  const ps=[{id:realId(me.id),name:me.name},...pick.values()];
  const st=Object.assign(fresh(ps.length,curSize(),prefs().no2),{v:1,names:ps.map(p=>p.name),keys:ps.map(p=>nameKey(p.name)),t0:Date.now()});
  st.rec=Object.fromEntries(st.keys.map(k=>[k,uid()]));
  const id=uid();
  try{await BNET.create({id,players:ps.map(p=>p.id),names:st.names,keys:st.keys,state:st,turn:0,ver:0,over:false})}
  catch(e){goText();toast(e.status===404||e.status===400?'В Supabase нет таблицы партий — нужно выполнить supabase.sql':'Нет связи — партия не создана');return}
  $('nDlg').hidden=true;cb.onNet(id);
};
return{open,close,fresh,prefs,curSize,botLevel,isOpen:()=>!$('nDlg').hidden};
})();
