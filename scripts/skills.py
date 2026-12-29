"""Generate portable skill snapshots and the Agent Skills discovery index."""
import gzip
import hashlib
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

check = '--check' in sys.argv
dest = Path('docs/.well-known/agent-skills')
if not check:
    dest.mkdir(parents=True, exist_ok=True)

def emit(path, data):
    if check:
        if not path.is_file() or path.read_bytes() != data:
            raise ValueError(f'Outdated {path}. Run npm run catalog.')
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

# Keep input paths explicit. Never collect developer working directories.
starter = ['check.mjs','start.mjs', 'LICENSE.txt', 'docs/LICENSE.txt', 'docs/THREE-LICENSE.txt',
           'docs/three.core.js','docs/three.module.js','docs/bridge.mjs',
           'docs/solve/catalog.json','docs/solve/city.mjs','docs/solve/city.LICENSE',
           'docs/solve/quality.mjs','docs/solve/quality.LICENSE']
starter += ['library/feedback.mjs','library/performance.mjs','streaming/plan.mjs','docs/solve/solutions.json']
starter += ['library/'+x+'.mjs' for x in ('index','validate','find','goals','tune','context')]
starter += ['docs/city/'+x for x in ('index.html','metro.glb','view.mjs','play.mjs','GLTFLoader.js','BufferGeometryUtils.js')]
starter += ['docs/library/'+x for x in ('index.html','presets.json','terrain.mjs','camera.mjs','validate.mjs','terrain.LICENSE','camera.LICENSE')]
starter += ['docs/'+side+'/'+x for side in ('pine','mesa') for x in ('index.html','farshore.json','local.json')]
# Avoid a second searchable copy of the engine, loader and binary sample in AI workspaces.
packed = ['docs/three.core.js','docs/three.module.js','docs/city/metro.glb',
          'docs/city/GLTFLoader.js','docs/city/BufferGeometryUtils.js']
for name in starter.copy():
    target = Path('skills/farshore/scripts') / name
    data = Path(name).read_bytes()
    if name in packed:
        target = Path(str(target)+'.gz')
        starter[starter.index(name)] = name+'.gz'
        if not target.exists() or gzip.decompress(target.read_bytes()) != data:
            emit(target, gzip.compress(data,mtime=0))
        continue
    if name == 'library/feedback.mjs':
        data=data.replace(b'../bridge.mjs',b'../docs/bridge.mjs')
    if name == 'check.mjs':
        data=data.replace(b'./bridge.mjs',b'./docs/bridge.mjs')
    if name == 'start.mjs':
        original = "const data=await readFile(new URL('./docs/'+name,import.meta.url))"
        if data.decode().count(original)!=1:
            raise ValueError('Review the portable loader for new asset handling')
        loader = '''const compressed=%s.includes('docs/'+name)
   const bytes=await readFile(new URL('./docs/'+name+(compressed?'.gz':''),import.meta.url))
   const data=compressed?(await import('node:zlib')).gunzipSync(bytes,{maxOutputLength:8388608}):bytes''' % json.dumps(packed)
        data = data.decode().replace(original,loader).encode()
    emit(target,data)
emit(Path('skills/blender-threejs-glb/scripts/LICENSE.txt'), Path('LICENSE.txt').read_bytes())
for f in ['world-stream.mjs','chunks.mjs','LICENSE.txt']:
    emit(Path('skills/threejs-world-streaming/scripts')/f, Path(f if f=='LICENSE.txt' else 'library/'+f).read_bytes())
starter.append('feedback.mjs')
skills = {'threejs-world-streaming':['world-stream.mjs','chunks.mjs','bench.mjs','test.mjs','LICENSE.txt'],'farshore': starter, 'blender-threejs-glb': ['check.mjs','read.mjs','LICENSE.txt'],
          'threejs-mobile-performance':['quality.mjs','quality.test.mjs','scroll.mjs','LICENSE.txt']}
index = {'$schema':'https://schemas.agentskills.io/discovery/0.2.0/schema.json','skills':[]}
for name, files in skills.items():
    folder = Path('skills') / name
    paths = ['SKILL.md', 'agents/openai.yaml'] + ['scripts/'+f for f in files]
    data = {key:(folder/key).read_bytes() for key in sorted(paths)}
    description = re.search(r'^description: (.+)$', data['SKILL.md'].decode(), re.M)[1]
    archive = dest / (name+'.zip')
    if not check:
        with ZipFile(archive,'w') as z:
            for key, contents in data.items():
                info=ZipInfo(key)
                info.external_attr=0o100644 << 16
                z.writestr(info,contents,compress_type=ZIP_DEFLATED,compresslevel=9)
    with ZipFile(archive) as z:
        if z.namelist()!=list(data) or any(z.read(k)!=v for k,v in data.items()):
            raise ValueError(f'Archive mismatch: {name}')
    digest=hashlib.sha256(archive.read_bytes()).hexdigest()
    index['skills'].append(dict(name=name,description=description,type='archive',url='./'+archive.name,digest='sha256:'+digest))
emit(dest/'index.json',(json.dumps(index,ensure_ascii=False,indent=2)+'\n').encode())
print('Verified',len(skills),'standalone skill archives')
