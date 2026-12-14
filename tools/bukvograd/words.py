# Словарь «Буквограда»: нарицательные существительные в начальной форме из словаря OpenCorpora.
# Источник: OpenCorpora (opencorpora.org), лицензия CC BY-SA 3.0. Берём его из пакета pymorphy3-dicts-ru:
#   pip download pymorphy3-dicts-ru --no-deps && unzip pymorphy3_dicts_ru-*.whl -d dicts
#   pip install pymorphy3 dawg2-python
#   python3 words.py dicts/pymorphy3_dicts_ru/data
# Результат — ../../bukvograd-words.txt: слова по алфавиту, у каждого слова сначала латинская буква —
# сколько первых букв взять у предыдущего слова (a — 0, b — 1, …), потом остаток слова.
import sys,re,pymorphy3
m=pymorphy3.MorphAnalyzer(path=sys.argv[1])
# имена, фамилии, отчества, география, организации, марки, сокращения, ошибки, просторечие, жаргон, устаревшее
BAD={'Name','Surn','Patr','Geox','Orgn','Trad','Abbr','Init','Erro','Dist','Infr','Slng','Arch','Litr'}
BRANDS={'мицубиси','шевроле','ауди','вольво','макдак'}
# грубые слова — для семейной игры не годятся
OBSC=re.compile(r'хуй|хуе[вн]|хуё|пизд|бляд|^ёб|[зву]аёб|уёб|мудак|мудил|^пидор|^пидар|педераст|залуп|гандон|гондон|шлюх|ублюд|пердун|пердеж|^(говн|жоп|дерьм|срак|ссык|сука$|сучка$|сучар|манда$)')
words=set()
for w,tag,nf,pid,idx in m.dictionary.iter_known_words():
  if tag.POS!='NOUN' or idx!=0:continue
  g=set(tag.grammemes)
  if 'nomn' not in g or g&BAD or OBSC.search(w):continue
  w=w.replace('ё','е')
  if re.fullmatch('[а-я]{2,15}',w) and w not in BRANDS:words.add(w)
# добавочные слова из extra.txt (по одному в строке, # — комментарий)
for x in open(__file__.rsplit('/',1)[0]+'/extra.txt',encoding='utf-8'):
  x=x.strip().lower().replace('ё','е')
  if x and not x.startswith('#'):
    assert re.fullmatch('[а-я]{2,15}',x),x
    words.add(x)
out=[];prev=''
for x in sorted(words):
  k=0
  while k<min(len(prev),len(x)) and prev[k]==x[k]:k+=1
  out.append(chr(97+k)+x[k:]);prev=x
head='# Словарь «Буквограда»: %d слов. Источник: OpenCorpora (opencorpora.org), лицензия CC BY-SA 3.0 (creativecommons.org/licenses/by-sa/3.0/deed.ru). Отбор: tools/bukvograd/words.py\n'%len(words)
open(__file__.rsplit('/',1)[0]+'/../../bukvograd-words.txt','w').write(head+''.join(out))
print(len(words),'слов')
