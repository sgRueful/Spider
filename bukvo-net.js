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
  // законченные партии игрока — для счёта встреч
  done(limit,p){
    const k=BNET.key(p);if(!k||!SUPA.url)return Promise.resolve([]);
    return api(`bg_games?select=id,names,keys,updated_at,score:state->score,end:state->end,quit:state->quit,size:state->size&keys=cs.${BNET.arr(k)}&over=is.true&order=updated_at.desc&limit=${limit||1000}`);
  },
  // Счёт встреч: для каждого соперника — партии, победы, ничьи, очки. В партии на 3–4 игроков
  // каждая пара сравнивается по своим очкам. Кто завершил партию досрочно — проиграл каждому из оставшихся.
  h2h(rows,p){
    const me=BNET.key(p),m=new Map();
    for(const r of rows){
      const i=r.keys.indexOf(me);if(i<0||!Array.isArray(r.score)||r.end===-3)continue;
      const quit=r.end===-2?r.quit:null;
      r.keys.forEach((k,j)=>{
        if(j===i)return;
        let o=m.get(k);if(!o)m.set(k,o={key:k,name:r.names[j],games:0,w:0,l:0,d:0,my:0,their:0,bestMy:null,bestTheir:null,last:[]});
        const a=r.score[i],b=r.score[j],res=quit===i?-1:quit===j?1:Math.sign(a-b);
        o.games++;if(res>0)o.w++;else if(res<0)o.l++;else o.d++;
        o.my+=a;o.their+=b;o.bestMy=Math.max(o.bestMy??-1e9,a);o.bestTheir=Math.max(o.bestTheir??-1e9,b);
        if(o.last.length<10)o.last.push({t:r.updated_at,size:r.size||15,a,b,res,n:r.keys.length,quit:quit!=null});
      });
    }
    return[...m.values()].sort((x,y)=>y.games-x.games||x.name.localeCompare(y.name,'ru'));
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
    if(!row||!row.over||!row.rec||!row.score||row.end===-3)return; // -3 — отменена до первого хода, не считается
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
  // Тот же состав игроков (порядок не важен)
  same:(a,b)=>a.length===b.length&&a.every(k=>b.includes(k)),
  // Завершить партию досрочно от имени игрока key — когда вместо неё начинают новую с тем же составом.
  // Если ходов ещё не было, партия отменяется (end -3) и в статистику не идёт; иначе — как «Завершить
  // эту партию»: завершившему поражение. Ответ — законченная партия (для записи в статистику).
  async close(id,key){
    for(let k=0;k<3;k++){
      const row=await BNET.get(id);if(!row)return null;
      const st=row.state;if(row.over||st.over)return null;
      const i=st.keys.indexOf(key);if(i<0)return null;
      const moved=(st.mv||[]).some(x=>x>0);
      Object.assign(st,{over:true,end:moved?-2:-3,quit:i});
      st.log=(st.log||[]).concat({p:i,text:moved?'завершил(а) партию — начата новая':'отменил(а) партию — начата новая',pts:0});
      try{await BNET.move(id,row.ver,st);return Object.assign({id,over:true,secs:(Date.now()-(st.t0||Date.now()))/1000},st)}
      catch(e){if(!BNET.conflict(e))throw e} // соперник как раз сходил — берём партию заново
    }
    throw new Error('не удалось завершить партию');
  },
  secs:r=>(Date.parse(r.updated_at)-Date.parse(r.created_at))/1000,
  // Кто ходит: «ваш ход» или имя
  whose(row,p){const i=row.keys.indexOf(BNET.key(p));return row.over?'партия окончена':row.turn===i?'ваш ход':'ход: '+row.names[row.turn]},
  others(row,p){const k=BNET.key(p);return row.names.filter((_,j)=>row.keys[j]!==k)},
};
