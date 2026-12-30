"""Run from checkout with uv run --with tiktoken python examples/compare-cost.py.
Synthetic valid inputs. Count commands, new source and stdout, excluding setup,
model reasoning, installation and capture. Time subprocess execution only.
"""
import json
from pathlib import Path
from statistics import median
from subprocess import run
from tempfile import TemporaryDirectory
from time import perf_counter
import tiktoken

# Small independent comparator for this fixture. Assumes valid schemas.
direct = """import fs from 'node:fs'
const [base,...runs]=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f)))
const cost=rows=>rows.reduce((sum,r)=>sum+r.calls,0)
let selected=null,best=cost(base)
runs.forEach((rows,i)=>{
 if(rows.length!==base.length)return
 for(const [t,r] of rows.entries()){
  const b=base[t]
  if(r.t!==t||r.seed!==b.seed||r.input!==b.input||r.facts.quest!==b.facts.quest||
     JSON.stringify(r.events)!==JSON.stringify(b.events))return
 }
 if(cost(rows)<best){best=cost(rows);selected=i+1}
})
console.log(JSON.stringify({selected}))
"""
enc = tiktoken.get_encoding('o200k_base')
cli = str(Path('farshore.mjs').resolve())
names = ['before.json','miss.json','twice.json','safe.json']
cases = {
    'direct': [['node','rank.mjs',*names]],
    'separate': [['farshore','compare','--strict',names[0],f] for f in names[1:]],
    'select': [['farshore','compare','--select',*names]],
}


def measure(label, root):
    outputs = []
    start = perf_counter()
    for cmd in cases[label]:
        args = ['node',cli,*cmd[1:]] if cmd[0]=='farshore' else cmd
        result = run(args,cwd=root,capture_output=True,text=True)
        assert result.returncode in (0,2), result.stderr+result.stdout
        outputs.append(result.stdout)
    ms = 1000*(perf_counter()-start)
    reports = list(map(json.loads,outputs))
    if label=='separate':
        assert [r['verdict'] for r in reports]==['mismatch','mismatch','fewer-calls']
    else:
        assert reports[0]['selected']==3
    count = lambda text: len(enc.encode(text))
    tokens = sum(count(' '.join(c)) for c in cases[label])+sum(map(count,outputs))
    return ms, tokens+(count(direct) if label=='direct' else 0)


with TemporaryDirectory() as tmp:
    root = Path(tmp)
    (root/'rank.mjs').write_text(direct)
    for name, payouts in zip(names,[1,0,2,1]):
        rows = [dict(t=t,seed=7,input='wait',calls=3 if name==names[0] else
                     1+int(t%5==0)+int(t==6 and payouts>0),
                     facts={'quest':bool(t>=6 and payouts)},
                     events=['reward']*payouts if t==6 else []) for t in range(11)]
        (root/name).write_text(json.dumps(rows))
    times = {k:[] for k in cases}
    labels = list(cases)
    for i in range(7):
        for label in labels[i%3:]+labels[:i%3]:
            ms,tokens = measure(label,root)
            if i:
                times[label].append(ms)
            if i==6:
                print(label, 'o200k_base',tokens,'median ms',round(median(times[label]),1))
