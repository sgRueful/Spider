// Независимая проверка решений решателя: сдаёт раздачу по номеру так же, как будет сдавать spider.html
// (mulberry32 + та же колода и тасовка), и проигрывает ходы по правилам игры.
// Запуск: SOL=1 ./solver 4 1 100 150 | node verify.js 4
function mulberry32(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function dealSeed(n,seed){
  const suits=n===1?[0]:n===2?[0,1]:[0,1,2,3],a=[];
  for(let k=0;k<8;k++){const s=suits[k%suits.length];for(let r=1;r<=13;r++)a.push({s,r,up:false})}
  const rnd=mulberry32(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  const cols=[];for(let c=0;c<10;c++){const col=a.splice(0,c<4?6:5);col[col.length-1].up=true;cols.push(col)}
  return{cols,stock:a,done:0};
}
const isRun=(col,i)=>{for(let k=i;k<col.length-1;k++){const a=col[k],b=col[k+1];if(!a.up||!b.up||a.s!==b.s||b.r!==a.r-1)return false}return col[i].up};
const flip=col=>{if(col.length)col[col.length-1].up=true};
function checkDone(S,t){const col=S.cols[t];if(col.length<13)return;const run=col.slice(-13);
  for(let k=0;k<13;k++){const c=run[k];if(!c.up||c.s!==run[0].s||c.r!==13-k)return}col.splice(-13);S.done++;flip(col)}
// проверить решение: '' — верно, иначе текст ошибки
function check(n,seed,sol){
  const S=dealSeed(n,seed);
  for(const m of sol.split(',')){
    if(m==='D'){if(!S.stock.length)return 'нет карт';if(S.cols.some(c=>!c.length))return 'сдача при пустом столбце';
      for(let c=0;c<10;c++){const cd=S.stock.pop();cd.up=true;S.cols[c].push(cd)}for(let c=0;c<10;c++)checkDone(S,c);continue}
    const [f,t,i]=m.split('-').map(Number),src=S.cols[f],dst=S.cols[t];
    if(!src||!dst||i>=src.length||!isRun(src,i))return 'не ряд '+m;
    if(dst.length){const top=dst[dst.length-1];if(!top.up||top.r!==src[i].r+1)return 'нельзя положить '+m}
    dst.push(...src.splice(i));flip(src);checkDone(S,t);
  }
  return S.done===8?'':'собрано мастей: '+S.done;
}
module.exports={dealSeed,check};
if(require.main===module){
  const n=+process.argv[2];let ok=0,bad=0;
  require('readline').createInterface({input:process.stdin}).on('line',line=>{
    const [seed,res,,,,sol]=line.trim().split(' ');if(res!=='ok')return;
    const err=check(n,+seed,sol);if(err){bad++;console.log(seed,'ОШИБКА',err)}else ok++;
  }).on('close',()=>console.log(`проверено: верно ${ok}, ошибок ${bad}`));
}
