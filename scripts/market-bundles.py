"""Build marketplace archives from the already extracted npm pack output."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json,sys,shutil
out=Path(sys.argv[1])
src=out/'temp'/'bundle'
base=json.loads(Path('plugin.json').read_text())
version=base['version']
assert json.loads((src/'package.json').read_text())['version']==version
def write(root,file,body):
 p=root/file
 p.parent.mkdir(exist_ok=True,parents=True)
 p.write_text(json.dumps(body,indent=2)+'\n')
for target in ['Claude','Antigravity','OpenAI','Gemini']:
 root=out/'temp'/target
 root.mkdir()
 for f in ['README.md','INSTALL.md','CONTRIBUTING.md','AGENTS.md','llms.txt','LICENSE.txt','package.json','glb','streaming','mcp.mjs','farshore.mjs','check.mjs','start.mjs','bridge.mjs','library','skills','docs']:
  # Project instructions are not Antigravity plugin rules.
  if target=='Antigravity' and f=='AGENTS.md':continue
  if (src/f).is_dir():shutil.copytree(src/f,root/f)
  else:shutil.copy2(src/f,root/f)
 if target=='Gemini':
  shutil.copy2('gemini-extension.json',root/'gemini-extension.json')
 elif target=='Claude':
  (root/'.claude-plugin').mkdir()
  for f in ['.claude-plugin/plugin.json','.claude-plugin/icon.png','.mcp.json']:
   shutil.copy2(f,root/f)
 else:
  (root/'assets').mkdir()
  shutil.copy2('.claude-plugin/icon.png',root/'assets/logo.png')
  prompts=['I got the quest reward twice. Show a checked example.','Align two Three.js zones at their entrances.','Show a checked example for updating distant NPCs less often.']
  if target=='Antigravity':
   write(root,'plugin.json',dict(name='farshore',displayName='Farshore',version=version,author=base['author'],description=base['description'],logo='assets/logo.png',suggestedPrompts=prompts))
   write(root,'mcp_config.json',{'mcpServers':{'farshore':{'command':'node','args':['${PLUGIN_ROOT}/mcp.mjs']}}})
  else:
   interface=dict(displayName='Farshore',shortDescription='Build and connect Three.js worlds',longDescription=base['description'],developerName='Farshore contributors',category='Developer Tools',defaultPrompt=prompts,websiteURL=base['homepage'])
   write(root,'plugin.json',dict(base,extensions={'com.openai':{'interface':interface}}))
   shutil.copy2('mcp.json',root/'mcp.json')
 assert len(list((root/'skills').glob('*/SKILL.md')))==4
 with ZipFile(out/f'Farshore-{target}-{version}.zip','w',compression=ZIP_DEFLATED) as z:
  for f in sorted(root.rglob('*')):
   if f.is_file():
    assert not f.is_symlink() and f.name not in ('.env','.DS_Store')
    z.write(f,f.relative_to(root))
