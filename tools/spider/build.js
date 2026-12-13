// Собирает итоги прогона (out/<масти>_*.txt), заново проверяет каждое решение (verify.js)
// и записывает в spider.html список проверенных раздач: DEALS={масти:{max,skip,lv}} (lv — сложность).
// В игру попадают номера 1..max, кроме skip (не решилось, не проверено или ошибка проверки).
// Запуск: node build.js
const fs=require('fs'),path=require('path'),{check}=require('./verify.js');
const PAGE=path.join(__dirname,'../../spider.html');
const TIER={20:0,150:1,600:2,2000:3};
const D={};
for(const n of [1,2,4]){
  const ok=new Set(),tier={};let max=0,bad=0;
  for(const f of fs.readdirSync(path.join(__dirname,'out')).filter(f=>f.startsWith(n+'_'))){
    for(const line of fs.readFileSync(path.join(__dirname,'out',f),'utf8').split('\n')){
      const [seed,res,,,w,sol]=line.trim().split(' ');if(!seed)continue;const s=+seed;
      if(res==='ok'){const err=check(n,s,sol);if(err){bad++;console.log(n,s,'ошибка проверки:',err)}else{ok.add(s);tier[s]=TIER[w]??3}}
    }
  }
  // max — последний номер, до которого прогон дошёл без пропусков в обработке
  const seen=new Set();
  for(const f of fs.readdirSync(path.join(__dirname,'out')).filter(f=>f.startsWith(n+'_')))
    for(const line of fs.readFileSync(path.join(__dirname,'out',f),'utf8').split('\n')){const s=+line.split(' ')[0];if(s)seen.add(s)}
  while(seen.has(max+1))max++;
  const skip=[];for(let s=1;s<=max;s++)if(!ok.has(s))skip.push(s);
  // сложность: какой ширины луча хватило (20 — лёгкая, 150 — средняя, 600 — трудная, 2000 — очень трудная),
  // по 2 бита на раздачу, base64
  const bytes=Buffer.alloc(Math.ceil(max/4));for(let s=1;s<=max;s++)bytes[(s-1)>>2]|=(tier[s]||0)<<(((s-1)&3)*2);
  D[n]={max,skip,lv:bytes.toString('base64')};
  const cnt=[0,0,0,0];for(let s=1;s<=max;s++)if(ok.has(s))cnt[tier[s]]++;
  console.log(`${n} ${n===1?'масть':'масти'}: номера 1..${max}, решено и проверено ${max-skip.length}, пропущено ${skip.length}${bad?`, ошибок проверки ${bad}`:''}; лёгких ${cnt[0]}, средних ${cnt[1]}, трудных ${cnt[2]}, очень трудных ${cnt[3]}`);
}
const page=fs.readFileSync(PAGE,'utf8');
const re=/\/\*DEALS\*\/[\s\S]*?\/\*\/DEALS\*\//;
if(!re.test(page))throw new Error('в spider.html нет метки /*DEALS*/');
fs.writeFileSync(PAGE,page.replace(re,()=>'/*DEALS*/const DEALS='+JSON.stringify(D)+';/*/DEALS*/'));
console.log('spider.html обновлён');
