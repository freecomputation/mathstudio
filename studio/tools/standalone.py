"""Bundle the preview for distribution. Run with Python 3.10+ from anywhere."""
import base64
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / 'preview'
TYPES = {'.png':'image/png', '.webp':'image/webp', '.ttf':'font/ttf', '.svg':'image/svg+xml'}

def data(path):
    return f'data:{TYPES[path.suffix]};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')

def build():
    html = (PREVIEW/'index.html').read_text()
    css = (PREVIEW/'studio.css').read_text() + '\n' + (PREVIEW/'glove.css').read_text()
    html = html.replace('<link rel="stylesheet" href="glove.css">','')
    icons = {f.stem:data(f) for f in sorted((ROOT/'ui/icons').glob('*.svg'))}
    css = re.sub(r'''url\(['"]?([^'")]+)['"]?\)''', lambda m:'url("'+data(PREVIEW/m[1])+'")', css)
    html = html.replace('<link rel="stylesheet" href="studio.css">','<style>'+css+'</style>')
    html = html.replace('../ui/icons/abacus.svg',icons['abacus'])
    def embed_script(match):
        text = (PREVIEW/match[1]).read_text()
        if match[1] == 'audio-map.js':
            music={f.stem:base64.b64encode(f.read_bytes()).decode('ascii')
                   for f in sorted((PREVIEW/'audio').glob('*.mp3'))}
            assert len(music)==8, 'Rebuild audio with node studio/tools/render_audio.cjs'
            text+='\nglobalThis.StudioAudioClips = '+json.dumps(music)+';'
        if match[1] == 'studio.js':
            text = text.replace("../ui/icons/'+name+'.svg", "'+embeddedIcons[name]+'")
            text = text.replace('../ui/icons/check.svg',icons['check'])
            text = text.replace('assets/wordmark.webp',data(PREVIEW/'assets/wordmark.webp'))
            text = "const embeddedIcons = " + json.dumps(icons) + ";\n" + text
        assert '</script' not in text.lower()
        return '<script>'+text+'</script>'
    html = re.sub(r'<script src="([^"]+)"></script>',embed_script,html)
    license_text = (ROOT/'ui/type/chalk/OFL.txt').read_text()
    return html.replace('</body>','<script type="text/plain" id="caveat-license">'+license_text+'</script>\n</body>')

if __name__ == '__main__':
    dest = Path(sys.argv[1] if len(sys.argv) > 1 else 'Math-Studio.html')
    dest.write_text(build(),encoding='utf8')
    print(dest, dest.stat().st_size, 'bytes')
