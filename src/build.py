# Copyright 2026 caraprince
# SPDX-License-Identifier: Apache-2.0
"""把 src/ 的檔案合成根目錄的 index.html（只需要 Python，不用另外裝套件）

用法：python src/build.py              產生 index.html
      python src/build.py 其他路徑.html  寫到別的地方，先試看用
"""
import base64
import hashlib
import json
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else SRC.parent / 'index.html'
SCRIPTS = ['core', 'audio', 'input', 'art', 'game', 'warrior', 'garlic', 'ui', 'update', 'main']


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


def put(html, mark, text):
    if html.count(mark) != 1:
        raise SystemExit(f'template.html 裡應該剛好有一個 {mark}')
    return html.replace(mark, text)


sprites = {f.stem: 'data:image/webp;base64,' + base64.b64encode(f.read_bytes()).decode() for f in (SRC / f'art/sprites/{n}.webp' for n in ('caramel', 'leaves', 'glaze', 'egg', 'gglaze', 'bulb', 'sprout'))}
changelog = json.loads(read('changelog.json'))
html = put(read('template.html'), '/*{{style.css}}*/', read('style.css'))
html = put(html, '{{icon}}', sprites['leaves'])
blocks = [f'<script>\n// 香菜布丁、皮蛋布丁、蒜頭布丁角色圖 Copyright 2026 caraprince，保留所有權利，不在 Apache 2.0 授權範圍內\nconst SPRITES = {json.dumps(sprites)};\nconst CHANGELOG = {json.dumps(changelog, ensure_ascii=False)};\n</script>']
for name in SCRIPTS:
    code = read(f'js/{name}.js')
    if '</script' in code.lower():
        raise SystemExit(f'{name}.js 裡不能出現 </script')
    blocks.append(f'<script>\n{code}\n</script>')
html = put(html, '<!--{{scripts}}-->', '\n'.join(blocks))
build = hashlib.sha256(html.encode('utf-8')).hexdigest()[:7]      # 內容有變，版本就會變
html = put(html, '{{build}}', build)
if len(sys.argv) == 1:
    (SRC.parent / 'version.json').write_text(json.dumps({'build': build}) + '\n', encoding='utf-8', newline='\n')
OUT.write_text(html, encoding='utf-8', newline='\n')
print(f'v{changelog[0]["v"]}（{build}），{len(html.encode("utf-8")) // 1024} KB -> {OUT}')
