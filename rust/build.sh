#!/bin/sh
# Requires rustc + wasm32-unknown-unknown target, and Python 3.
set -eu
cd "$(dirname "$0")"
"${RUSTC:-rustc}" --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=3 -C panic=abort -C strip=symbols project.rs -o project.wasm
python3 -c "import base64,pathlib; p=pathlib.Path('bridge-template.js'); pathlib.Path('../projector.js').write_text(p.read_text().replace('__WASM_BASE64__',base64.b64encode(pathlib.Path('project.wasm').read_bytes()).decode()))"
