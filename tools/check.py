"""Run before packaging. Python 3, standard library only."""
from pathlib import Path
import json,re
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
def read(name):return json.loads((root/'content'/name).read_text())
catalog=read('catalog.json'); sources=read('sources.json'); seen=set()
assert catalog and len({c['id'] for c in catalog})==len(catalog)
for c in catalog:
 assert (root/c['image']).is_file()
 for a in read(c['file']):
  assert a['category']==c['id'] and a['id'] not in seen and re.fullmatch('[A-Za-z0-9_-]+',a['id'])
  seen.add(a['id'])
  for key in ('title','body','fact','reflection','learningGoal','sources','reviewStatus','contentVersion'):assert a[key],(a['id'],key)
  assert isinstance(a['body'],list) and all(isinstance(p,str) and p.strip() for p in a['body'])
  assert (root/a['image']).is_file()
  q=a['quiz'];assert len(set(q['choices']))==3 and q['correct'] in range(3) and q['prompt'] and q['feedback']
  assert re.fullmatch(r'\d{4}-\d{2}-\d{2}',a['sourceCheckedAt'])
  for model in ([a['model']] if a.get('model') else []) + a.get('extraModels',[]):
   assert all(model.get(field) for field in ('kind','title','start','end','note'))
   assert ('case "'+model['kind']+'":') in (root/'models.js').read_text()
  for k in a['sources']:
   assert sources[k]['entries']
   for e in sources[k]['entries']:assert e['text'] and urlsplit(e['url']).scheme=='https'
print(f'{len(catalog)} categories, {len(seen)} articles. OK')
