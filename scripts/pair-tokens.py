# /// script
# requires-python = ">=3.10"
# dependencies = ["tiktoken==0.12.0"]
# ///
"""Run from repository root with uv run scripts/pair-tokens.py. No model calls."""
import json, subprocess
import tiktoken
cases = json.loads(subprocess.check_output(['node','scripts/pair-cases.mjs']))
results = {}
for encoding in ('o200k_base','cl100k_base'):
    encode = tiktoken.get_encoding(encoding).encode_ordinary
    results[encoding] = [
        [case['name'],case['expected'],len(encode(case['raw'])),len(encode(case['local']))]
        for case in cases
    ]
print(json.dumps(results,indent=2))
