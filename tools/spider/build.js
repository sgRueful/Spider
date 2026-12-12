// Собирает итоги прогона (out/<масти>_*.txt), заново проверяет каждое решение (verify.js)
// и записывает в spider.html список проверенных раздач: DEALS={масти:{max,skip}}.
// В игру попадают номера 1..max, кроме skip (не решилось, не проверено или ошибка проверки).
// Запуск: node build.js
const fs=require('fs'),path=require('path'),{check}=require('./verify.js');
const PAGE=path.join(__dirname,'../../spider.html');
const D={};
for(const n of [1,2,4]){
  const ok=new Set();let max=0,bad=0;
  for(const f of fs.readdirSync(path.join(__dirname,'out')).filter(f=>f.startsWith(n+'_'))){
    for(const line of fs.readFileSync(path.join(__dirname,'out',f),'utf8').split('\n')){
      const [seed,res,,,,sol]=line.trim().split(' ');if(!seed)continue;const s=+seed;
      if(res==='ok'){const err=check(n,s,sol);if(err){bad++;console.log(n,s,'ошибка проверки:',err)}else ok.add(s)}
    }
  }
  // max — последний номер, до которого прогон дошёл без пропусков в обработке
  const seen=new Set();
  for(const f of fs.readdirSync(path.join(__dirname,'out')).filter(f=>f.startsWith(n+'_')))
    for(const line of fs.readFileSync(path.join(__dirname,'out',f),'utf8').split('\n')){const s=+line.split(' ')[0];if(s)seen.add(s)}
  while(seen.has(max+1))max++;
  const skip=[];for(let s=1;s<=max;s++)if(!ok.has(s))skip.push(s);
  D[n]={max,skip};
  console.log(`${n} ${n===1?'масть':'масти'}: номера 1..${max}, решено и проверено ${max-skip.length}, пропущено ${skip.length}${bad?`, ошибок проверки ${bad}`:''}`);
}
const page=fs.readFileSync(PAGE,'utf8');
const re=/\/\*DEALS\*\/[\s\S]*?\/\*\/DEALS\*\//;
if(!re.test(page))throw new Error('в spider.html нет метки /*DEALS*/');
fs.writeFileSync(PAGE,page.replace(re,()=>'/*DEALS*/const DEALS='+JSON.stringify(D)+';/*/DEALS*/'));
console.log('spider.html обновлён');
