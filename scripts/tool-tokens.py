# /// script
# requires-python = ">=3.10"
# dependencies = ["tiktoken==0.12.0"]
# ///
"""Measure the JSON tools array from the actual local MCP process, not model billing."""
import json,os,subprocess
import tiktoken
encoders=[tiktoken.get_encoding(key) for key in ('o200k_base','cl100k_base')]
request='{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n'
print('selection  count  bytes  o200k_base  cl100k_base')
for selection in ('','auto','start,tune','connect,check','glb','stream','library'):
    env=dict(os.environ,FARSHORE_TOOLS=selection,FARSHORE_PROJECT='',FARSHORE_INTERNAL='1')
    value=json.loads(subprocess.check_output(['node','mcp.mjs'],input=request,text=True,env=env))['result']['tools']
    text=json.dumps(value,ensure_ascii=False,separators=(',',':'))
    print(selection or 'default',len(value),len(text.encode()),*[len(e.encode_ordinary(text)) for e in encoders])
