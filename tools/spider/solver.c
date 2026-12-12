// Решатель «Паука» для отбора раздач: раздача по номеру (как в spider.html), поиск в глубину
// с упорядочиванием ходов по оценке и таблицей уже виденных позиций. Решение с открытыми картами.
// Сборка: gcc -O2 -o solver solver.c
// Запуск: ./solver <масти 1|2|4> <с номера> <по номер> <предел позиций на раздачу>
// Печатает строки: <номер> <ok|fail> <позиций> <ходов в решении>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#define NC 10
#define UPF 64
#define ML 64
#define MAXD 4000
typedef struct { uint8_t len[NC]; uint8_t ns; uint8_t c[NC][ML]; } St;
static uint8_t stock[64];
static inline int S_(uint8_t x){return (x>>4)&3;} static inline int R_(uint8_t x){return x&15;} static inline int UP(uint8_t x){return x&UPF;}

// --- раздача: тот же генератор, что в spider.html (mulberry32 + тасовка Фишера–Йейтса) ---
static uint32_t rs_;
static uint32_t rnd32(void){uint32_t t=(rs_+=0x6D2B79F5u);t=(t^(t>>15))*(t|1u);t^=t+((t^(t>>7))*(t|61u));return t^(t>>14);}
static void dealSeed(int n,uint32_t seed,St*st){
  uint8_t a[104];int k=0;int suits[4]={0,1,2,3};int ns=n==1?1:n==2?2:4;
  for(int d=0;d<8;d++){int s=suits[d%ns];for(int r=1;r<=13;r++)a[k++]=s*16+r;}
  rs_=seed;for(int i=103;i>0;i--){int j=(int)(((uint64_t)rnd32()*(uint64_t)(i+1))>>32);uint8_t t=a[i];a[i]=a[j];a[j]=t;}
  memset(st,0,sizeof *st);int p=0;
  for(int c=0;c<NC;c++){int m=c<4?6:5;for(int i=0;i<m;i++)st->c[c][i]=a[p++];st->len[c]=m;st->c[c][m-1]|=UPF;}
  st->ns=0;for(;p<104;p++)stock[st->ns++]=a[p]; // сдача берёт с конца: stock[ns-1] идёт в столбец 0
}

static int runStart(const St*s,int a){int n=s->len[a];if(!n)return -1;int i=n-1;while(i>0){uint8_t p=s->c[a][i-1],q=s->c[a][i];if(!UP(p)||S_(p)!=S_(q)||R_(p)!=R_(q)+1)break;i--;}return i;}
static void norm(St*s){for(int a=0;a<NC;a++){for(;;){int n=s->len[a];if(n&&!UP(s->c[a][n-1]))s->c[a][n-1]|=UPF;int i=runStart(s,a);if(i>=0&&n-i>=13&&R_(s->c[a][n-13])==13){s->len[a]-=13;continue;}break;}}}
static int cmpcol(const St*s,int x,int y){int lx=s->len[x],ly=s->len[y];int m=lx<ly?lx:ly;int r=memcmp(s->c[x],s->c[y],m);if(r)return r;return lx-ly;}
typedef struct {uint64_t h1,h2;} K;
static K keyof(const St*s){int ord[NC];for(int i=0;i<NC;i++)ord[i]=i;
 if(s->ns==0)for(int i=1;i<NC;i++){int t=ord[i],j=i;while(j>0&&cmpcol(s,ord[j-1],t)>0){ord[j]=ord[j-1];j--;}ord[j]=t;}
 uint64_t h1=1469598103934665603ULL^s->ns,h2=0x9E3779B97F4A7C15ULL+s->ns;
 for(int k=0;k<NC;k++){int a=ord[k];for(int i=0;i<s->len[a];i++){uint8_t x=s->c[a][i];h1=(h1^x)*1099511628211ULL;h2=(h2^(x+0x55))*0xff51afd7ed558ccdULL;h2^=h2>>29;}h1=(h1^0xFF)*1099511628211ULL;h2=(h2^0x1FF)*0xc4ceb9fe1a85ec53ULL;h2^=h2>>31;}
 K k;k.h1=h1|1;k.h2=h2;return k;}
static K*tab;static uint64_t mask,cnt;
static int insert(K k){uint64_t i=(k.h1^(k.h2>>7))&mask;for(;;){if(tab[i].h1==0){tab[i]=k;cnt++;return 1;}if(tab[i].h1==k.h1&&tab[i].h2==k.h2)return 0;i=(i+1)&mask;}}
static int total(const St*s){int t=s->ns;for(int a=0;a<NC;a++)t+=s->len[a];return t;}
static int heur(const St*s){int v=total(s)*20;for(int a=0;a<NC;a++){int n=s->len[a];if(!n){v-=15;continue;}
  for(int k=0;k<n;k++){uint8_t x=s->c[a][k];if(!UP(x)){v+=8;continue;}if(k>0&&UP(s->c[a][k-1])){uint8_t p=s->c[a][k-1];if(S_(p)==S_(x)&&R_(p)==R_(x)+1)v-=2;else if(R_(p)==R_(x)+1)v+=1;else v+=4;}}}
 return v;}
typedef struct {St s;int h;} Ch;
typedef struct {Ch*ch;int n,k;} Fr;
static int cmpch(const void*x,const void*y){return ((Ch*)x)->h-((Ch*)y)->h;}
static Fr stk[MAXD];static Ch tmp[2000];
// можно ли на открытую карту e положить ряд её масти, который уже лежит сверху какой-то колонки
static int canJoin(const St*s,uint8_t e,int skip){if(!UP(e)||R_(e)==1)return 0;
 for(int a=0;a<NC;a++){if(a==skip)continue;int L=s->len[a];if(!L)continue;int rs=runStart(s,a);
  for(int i=rs;i<L;i++){uint8_t x=s->c[a][i];if(S_(x)==S_(e)&&R_(x)+1==R_(e)){if(i==0||!(UP(s->c[a][i-1])&&S_(s->c[a][i-1])==S_(x)&&R_(s->c[a][i-1])==R_(x)+1))return 1;}}}
 return 0;}
static int gen(const St*s,Ch*out){int n=0;
 for(int a=0;a<NC;a++){int L=s->len[a];if(!L)continue;int rs=runStart(s,a);
  for(int i=rs;i<L;i++){uint8_t mv=s->c[a][i];
   int reveal=i>0&&!UP(s->c[a][i-1]),empties=i==0;
   uint8_t E=i>0?s->c[a][i-1]:0;
   for(int b=0;b<NC;b++){if(b==a)continue;int lb=s->len[b];int same=0;
    if(lb){uint8_t t=s->c[b][lb-1];if(R_(t)!=R_(mv)+1)continue;same=S_(t)==S_(mv);}
    else if(i==0)continue;
    if(i>rs&&!same)continue;                       // ряд одной масти режем только чтобы положить на ту же масть
    if(!same&&!reveal&&!(empties&&lb)&&!(i>0&&UP(E)&&canJoin(s,E,a)))continue;
    if(!lb&&!reveal&&!(UP(E)&&canJoin(s,E,a))&&!(s->ns&&i==rs))continue; // пустой столбец надо занять, чтобы сдать
    St ns=*s;int m=L-i;memcpy(&ns.c[b][lb],&ns.c[a][i],m);ns.len[b]+=m;ns.len[a]=i;norm(&ns);
    if(!insert(keyof(&ns)))continue;
    out[n].s=ns;out[n].h=heur(&ns);n++;}}}
 if(s->ns){int ok=1;for(int a=0;a<NC;a++)if(!s->len[a])ok=0;
  if(ok){St ns=*s;for(int c=0;c<NC;c++){uint8_t x=stock[--ns.ns]|UPF;ns.c[c][ns.len[c]++]=x;}norm(&ns);
   if(insert(keyof(&ns))){out[n].s=ns;out[n].h=heur(&ns)+30;n++;}}}
 qsort(out,n,sizeof(Ch),cmpch);return n;}
static int push(int sp,const St*s){stk[sp].n=gen(s,tmp);stk[sp].ch=malloc(sizeof(Ch)*(stk[sp].n+1));memcpy(stk[sp].ch,tmp,sizeof(Ch)*stk[sp].n);stk[sp].k=0;return sp+1;}
// 1 — решено, 0 — не нашлось в пределах limit позиций
static int solve(const St*st0,uint64_t limit,int*depth){
 memset(tab,0,(mask+1)*sizeof(K));cnt=0;St st=*st0;norm(&st);insert(keyof(&st));
 int sp=push(0,&st),res=0;
 while(sp){Fr*f=&stk[sp-1];
  if(f->k>=f->n){free(f->ch);sp--;continue;}
  Ch*c=&f->ch[f->k++];
  if(total(&c->s)==0){res=1;*depth=sp;break;}
  if(cnt>limit)break;
  if(sp>=MAXD)continue;
  sp=push(sp,&c->s);
 }
 while(sp){free(stk[sp-1].ch);sp--;}
 return res;}
int main(int argc,char**argv){
 if(argc<5){fprintf(stderr,"usage: solver <1|2|4> <from> <to> <limit>\n");return 1;}
 int n=atoi(argv[1]);uint32_t from=strtoul(argv[2],0,10),to=strtoul(argv[3],0,10);uint64_t limit=strtoull(argv[4],0,10);
 int bits=23;while((1ULL<<bits)<limit*2&&bits<28)bits++;mask=(1ULL<<bits)-1;tab=malloc((mask+1)*sizeof(K));
 for(uint32_t seed=from;seed<to;seed++){St st;dealSeed(n,seed,&st);int d=0;int r=solve(&st,limit,&d);
  printf("%u %s %llu %d\n",seed,r?"ok":"fail",(unsigned long long)cnt,d);fflush(stdout);}
 return 0;}
