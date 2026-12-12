// Решатель «Паука» для отбора раздач: раздача по номеру (как в spider.html), лучевой поиск по слоям.
// На каждом шаге оставляем лучшие позиции отдельно для каждого числа оставшихся сдач (так ранние
// и поздние стадии не вытесняют друг друга); оценка — «беспорядок»: число разрывов в столбцах.
// Решение ищется с открытыми картами: найдено — значит, раздача точно решаема.
// Сборка: gcc -O2 -o solver solver.c
// Запуск: ./solver <масти 1|2|4> <с номера> <по номер> <ширина луча> [ширина2 ...]
// (если с первой шириной не решилось, пробует следующие). Печатает: <номер> <ok|fail> <позиций> <ходов> <ширина>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#define NC 10
#define UPF 64
#define ML 64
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
static uint64_t*tab;static uint64_t mask,cnt;
static int insert(K k){uint64_t h=k.h1^(k.h2*0x9E3779B97F4A7C15ULL);if(!h)h=1;uint64_t i=h&mask;for(;;){if(tab[i]==0){tab[i]=h;cnt++;return 1;}if(tab[i]==h)return 0;i=(i+1)&mask;}}
static int total(const St*s){int t=s->ns;for(int a=0;a<NC;a++)t+=s->len[a];return t;}
// длина ряда масти suit сверху столбца (0, если верхняя карта другой масти)
static int seqOf(const St*s,int a,int suit){int n=s->len[a];if(!n||S_(s->c[a][n-1])!=suit)return 0;return n-runStart(s,a);}
// беспорядок: по 1 за каждый «кусок» столбца (закрытая карта — отдельный кусок), минус столбцы,
// которые начинаются с короля или могут целиком лечь на другой столбец, минус пустые столбцы
static int chaos(const St*s){int c=0,fr=0;
 for(int a=0;a<NC;a++){int n=s->len[a];if(!n){fr++;continue;}
  for(int k=0;k<n;k++){uint8_t x=s->c[a][k];if(k==0||!UP(x)||!UP(s->c[a][k-1])||S_(s->c[a][k-1])!=S_(x)||R_(s->c[a][k-1])!=R_(x)+1)c++;}
  uint8_t b=s->c[a][0];if(R_(b)==13){c--;continue;}
  for(int j=0;j<NC;j++){if(j==a||!s->len[j])continue;if(R_(s->c[j][s->len[j]-1])==R_(b)+1){c--;break;}}}
 while(fr>0&&c>0){fr--;c--;}return c;}
static int score(const St*s){int pl=0,fr=0;for(int a=0;a<NC;a++){int n=s->len[a];if(!n){fr++;continue;}pl+=n-runStart(s,a);}
 int off=104-total(s);return chaos(s)*256-(pl+off+fr);}
typedef struct {int sc;uint32_t i;uint32_t par;uint16_t mv;} C;
// история ходов: для каждой оставленной позиции — родитель и ход (столбец-откуда*1000+куда*64+номер карты, 0xFFFF — сдача)
typedef struct {uint32_t par;uint16_t mv;} HE;static HE*hist;static uint32_t nhist,maxhist;static uint32_t*curh;static uint32_t gpar;static int sol[1200];static int nsol;
static int cmpC(const void*x,const void*y){const C*a=x,*b=y;return a->sc<b->sc?-1:a->sc>b->sc?1:(a->i<b->i?-1:a->i>b->i);}
static St*cur,*nxt;static C*cand;static uint32_t ncur,nnxt,maxn;static int found;
static void finish(uint32_t h,uint16_t last){nsol=0;sol[nsol++]=last;while(h){sol[nsol++]=hist[h].mv;h=hist[h].par;}}
static void add(const St*ns,uint16_t mv){if(found)return;if(!insert(keyof(ns)))return;if(total(ns)==0){found=1;finish(gpar,mv);return;}if(nnxt>=maxn)return;
 nxt[nnxt]=*ns;cand[nnxt].sc=score(ns);cand[nnxt].i=nnxt;cand[nnxt].par=gpar;cand[nnxt].mv=mv;nnxt++;}
static void expand(const St*s){
 int anyEmpty=0;for(int a=0;a<NC;a++)if(!s->len[a])anyEmpty=1;
 for(int a=0;a<NC;a++){int L=s->len[a];if(!L)continue;int rs=runStart(s,a);int suit=S_(s->c[a][L-1]);int full=L-rs;
  for(int i=L-1;i>=rs;i--){uint8_t mv=s->c[a][i];int m=L-i;int split=i>rs; // разрываем ряд масти
   int toEmpty=0;
   for(int b=0;b<NC;b++){if(b==a)continue;int lb=s->len[b];
    if(lb){uint8_t t=s->c[b][lb-1];if(R_(t)!=R_(mv)+1)continue;
     if(split&&seqOf(s,b,suit)+m<=full)continue;} // разрывать ряд можно, только чтобы удлинить ряд той же масти
    else{if(toEmpty)continue; // все пустые столбцы одинаковы
     if(!s->ns){if(i==0)continue;if(split)continue;} // без сдач: не гонять столбец в пустой и не рвать ряды
     toEmpty=1;}
    St ns=*s;memcpy(&ns.c[b][lb],&ns.c[a][i],m);ns.len[b]+=m;ns.len[a]=i;norm(&ns);add(&ns,(uint16_t)(a*1000+b*64+i));if(found)return;}}}
 if(s->ns&&!anyEmpty){St ns=*s;for(int c=0;c<NC;c++){uint8_t x=stock[--ns.ns]|UPF;ns.c[c][ns.len[c]++]=x;}norm(&ns);add(&ns,0xFFFF);}}
#define MAXDEPTH 500
static int solve(const St*st0,int width,int*depth){
 memset(tab,0,(mask+1)*sizeof(uint64_t));cnt=0;found=0;
 St st=*st0;norm(&st);ncur=1;cur[0]=st;insert(keyof(&st));nhist=1;curh[0]=0;
 for(*depth=1;*depth<MAXDEPTH;(*depth)++){
  nnxt=0;for(uint32_t k=0;k<ncur&&!found;k++){gpar=curh[k];expand(&cur[k]);}
  if(found)return 1;if(!nnxt)return 0;
  qsort(cand,nnxt,sizeof(C),cmpC);
  int per[7]={0};uint32_t n=0;
  for(uint32_t k=0;k<nnxt;k++){const St*x=&nxt[cand[k].i];int lv=x->ns/10;if(per[lv]>=width)continue;per[lv]++;if(nhist>=maxhist)return 0;hist[nhist].par=cand[k].par;hist[nhist].mv=cand[k].mv;curh[n]=nhist++;cur[n++]=*x;}
  ncur=n;
  if(cnt>mask/10*7){memset(tab,0,(mask+1)*sizeof(uint64_t));cnt=0;} // таблица почти полна — забываем старое
 }
 return 0;}
int main(int argc,char**argv){
 if(argc>2&&!strcmp(argv[1],"-f")){ // позиция из stdin: по столбцам «число карт, затем масть ранг открыта»; затем колода «число, масть ранг»
  int maxw=0;for(int k=2;k<argc;k++){int w=atoi(argv[k]);if(w>maxw)maxw=w;}
  mask=(1ULL<<24)-1;tab=malloc((mask+1)*sizeof(uint64_t));
  maxn=(uint32_t)maxw*6*80+1000;cur=malloc(sizeof(St)*maxw*6+16);nxt=malloc(sizeof(St)*maxn);cand=malloc(sizeof(C)*maxn);curh=malloc(sizeof(uint32_t)*(maxw*6+16));maxhist=(uint32_t)maxw*6*MAXDEPTH+16;hist=malloc(sizeof(HE)*maxhist);
  St st;memset(&st,0,sizeof st);
  for(int a=0;a<NC;a++){int n;if(scanf("%d",&n)!=1)return 2;st.len[a]=n;for(int i=0;i<n;i++){int su,r,u;if(scanf("%d %d %d",&su,&r,&u)!=3)return 2;st.c[a][i]=su*16+r+(u?UPF:0);}}
  int ns;if(scanf("%d",&ns)!=1)return 2;for(int i=0;i<ns;i++){int su,r;if(scanf("%d %d",&su,&r)!=2)return 2;stock[i]=su*16+r;}st.ns=ns;
  for(int k=2;k<argc;k++){int w=atoi(argv[k]),d=0;int r=solve(&st,w,&d);printf("width %d: %s, позиций %llu, ходов %d\n",w,r?"РЕШАЕТСЯ":"не найдено",(unsigned long long)cnt,d);fflush(stdout);
   if(r){for(int q=nsol-1;q>=0;q--){int m=sol[q];if(m==0xFFFF)printf("D");else printf("%d-%d-%d",m/1000,(m%1000)/64,(m%1000)%64);if(q)printf(",");}printf("\n");break;}}
  return 0;}
 if(argc<5){fprintf(stderr,"usage: solver <1|2|4> <from> <to> <width> [width2 ...]\n");return 1;}
 int n=atoi(argv[1]);uint32_t from=strtoul(argv[2],0,10),to=strtoul(argv[3],0,10);
 int maxw=0;for(int k=4;k<argc;k++){int w=atoi(argv[k]);if(w>maxw)maxw=w;}
 mask=(1ULL<<24)-1;tab=malloc((mask+1)*sizeof(uint64_t));
 maxn=(uint32_t)maxw*6*80+1000;cur=malloc(sizeof(St)*maxw*6+16);nxt=malloc(sizeof(St)*maxn);cand=malloc(sizeof(C)*maxn);curh=malloc(sizeof(uint32_t)*(maxw*6+16));maxhist=(uint32_t)maxw*6*MAXDEPTH+16;hist=malloc(sizeof(HE)*maxhist);
 int prt=getenv("SOL")!=0;
 for(uint32_t seed=from;seed<to;seed++){St st;dealSeed(n,seed,&st);int d=0,r=0,w=0;uint64_t tot=0;
  for(int k=4;k<argc&&!r;k++){w=atoi(argv[k]);r=solve(&st,w,&d);tot+=cnt;}
  printf("%u %s %llu %d %d",seed,r?"ok":"fail",(unsigned long long)tot,d,w);
  if(r&&prt){printf(" ");for(int k=nsol-1;k>=0;k--){int m=sol[k];if(m==0xFFFF)printf("D");else printf("%d-%d-%d",m/1000,(m%1000)/64,(m%1000)%64);if(k)printf(",");}}
  printf("\n");fflush(stdout);}
 return 0;}
