// «Буквоград» по сети: партии лежат в Supabase, в таблице bg_games (см. supabase.sql).
// Подключается после common.js на главной и на странице игры.
const BNET={
  // игрок узнаёт свои партии по имени (как и статистика: одно имя — один игрок на всех устройствах)
  key(p){p=p||curP();return p?nameKey(p.name):''},
  arr:k=>encodeURIComponent('{"'+String(k).replace(/(["\\])/g,'\\$1')+'"}'),
  // партии игрока: сначала свежие
  mine(limit,p){
    const k=BNET.key(p);if(!k||!SUPA.url)return Promise.resolve([]);
    return api(`bg_games?select=id,names,keys,turn,ver,over,created_at,updated_at,score:state->score,mv:state->mv,rec:state->rec,end:state->end,quit:state->quit&keys=cs.${BNET.arr(k)}&order=updated_at.desc&limit=${limit||20}`);
  },
  ver:id=>api(`bg_games?select=ver&id=eq.${encodeURIComponent(id)}`).then(r=>r[0]?r[0].ver:null),
  get:id=>api(`bg_games?select=id,ver,over,state&id=eq.${encodeURIComponent(id)}`).then(r=>r[0]||null),
  create:row=>post('bg_games',[row]),
  // ход: база примет его, только если партия всё ещё версии from (иначе ответ 409)
  move:(id,from,state)=>api('rpc/bg_move',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({gid:id,from_ver:from,new_state:state,new_turn:state.turn,is_over:!!state.over})}),
  conflict:e=>e&&(e.status===409||e.code==='PT409'),
  // Результат законченной партии — в статистику каждому участнику, который играет на этом телефоне.
  // У каждого участника свой номер записи (state.rec), так что с двух телефонов одного игрока она не задвоится.
  DONE:'bukvonet-rec-v1',
  record(row){
    if(!row||!row.over||!row.rec||!row.score)return;
    const done=new Set(lsGet(BNET.DONE,[]));let any=false;
    for(const p of P.list){
      const i=row.keys.indexOf(nameKey(p.name)),rid=row.rec[row.keys[i]];
      if(i<0||!rid||done.has(rid))continue;
      const mine=row.score[i];
      recordGame({id:rid,player_id:p.id,game:'bukvograd',suits:3,won:BNET.won(row.score,i,row.end===-2?row.quit:null),score:mine,moves:Math.max(1,(row.mv||[])[i]||0),
        seconds:Math.max(0,Math.min(9999999,Math.round(row.secs||0)))});
      done.add(rid);any=true;
    }
    if(any)lsSet(BNET.DONE,[...done].slice(-500));
  },
  // Победа: очков больше, чем у каждого соперника. Кто завершил партию досрочно — проиграл,
  // а победитель выбирается из остальных
  won(score,i,quit){
    if(i===quit)return false;
    const rest=score.filter((_,j)=>j!==i&&j!==quit);
    return!rest.length||score[i]>Math.max(...rest);
  },
  secs:r=>(Date.parse(r.updated_at)-Date.parse(r.created_at))/1000,
  // Кто ходит: «ваш ход» или имя
  whose(row,p){const i=row.keys.indexOf(BNET.key(p));return row.over?'партия окончена':row.turn===i?'ваш ход':'ход: '+row.names[row.turn]},
  others(row,p){const k=BNET.key(p);return row.names.filter((_,j)=>row.keys[j]!==k)},
};
