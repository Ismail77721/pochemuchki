"""Build the static JSON catalogue from the approved section structure."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / 'docs/CONTENT_PLAN_POCHEMUCHKI_v1.20.md'
NAMES = dict(zip('WATER AIR LIGHT EARTH SPACE MAT SND HEAT BYT TECH MYTH'.split(), 'Вода и её свойства|Воздух и погода|Свет и цвет|Земля и природа|Космос|Вещества и материалы|Звук|Огонь и тепло|Наука вокруг нас|Техника вокруг нас|Мифы и заблуждения'.split('|')))
def save(name, obj):
    (ROOT/'content'/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def field(text,label):
    m=re.search(r'^\*\*(?:'+label+r')\*\* (.+)',text,re.M)
    return m[1].strip() if m else ''
def import_plan():
    s=PLAN.read_text()
    sources={}
    for key,ref in re.findall(r'^- \*\*([A-Z]+(?:-S)?\d{2})\*\* (.+)',s,re.M):
        if key.startswith('R'):continue
        sources[key]=ref.strip('— ')
    old_models=json.loads((ROOT/'tools/water-models.json').read_text())
    catalogue=[]; groups={}
    for key,title,data in re.findall(r'^### ([A-Z]+-\d\d)\. ([^\n]+)\n([\s\S]*?)(?=^#{2,3} |\Z)',s,re.M):
        group=key.split('-')[0];cat=group.lower()
        if group not in groups:
            groups[group]=[]
            catalogue.append(dict(id=cat,title=NAMES[group],file=cat+'.json',image='assets/'+cat+'.webp'))
        body=field(data,r'Текст статьи\.')
        sentences=re.split(r'(?<=[.!?])\s+(?=[А-ЯЁ])',body)
        reflection=next((x for x in sentences if re.search(r'\b(?:Аллах|Всевышн)',x)),'')
        if reflection:sentences.remove(reflection)
        q=data.split('**Проверь себя:**',1)[1].split('**Источники:**')[0]
        ans=re.search(r'\*\*(?:Правильный ответ:\s*|Ответ\s+)([АБВ])[.:]?\*\*:?[ ]*(.+)',q)
        pre=q[:ans.start()]
        opt=list(re.finditer(r'(?:^- |(?<!\S))([АБВ])\s*(?:[.—–])\s*',pre,re.M))
        choices=[pre[x.end():opt[i+1].start() if i+1<len(opt) else None].strip(' ;\n') for i,x in enumerate(opt)]
        ref=field(data,'Источники:').split('Статус')[0]
        keys=list(dict.fromkeys(re.findall(r'\b(?:[A-Z]+-S|[SMLGP])\d\d\b',ref)))
        assert keys and all(k in sources for k in keys) and len(choices)==3 and body,key
        a=dict(id=key,category=cat,title=title,reflection=reflection,summary=field(data,'Короткий ответ:'),body=[' '.join(sentences[i:i+3]) for i in range(0,len(sentences),3)],fact=field(data,'Интересный факт:'),image='assets/'+key+'.webp',quiz=dict(prompt=pre[:opt[0].start()].strip(),choices=choices,correct='АБВ'.index(ans[1]),feedback=ans[2].strip()),reviewStatus='editorial-draft',sourceCheckedAt='2026-11-28',sources=keys)
        a.update(old_models.get(key,{}))
        groups[group].append(a)
    for group,items in groups.items():save(group.lower()+'.json',items)
    save('catalog.json',catalogue)
    save('reference-register.json',sources)
if __name__=='__main__':import_plan()
