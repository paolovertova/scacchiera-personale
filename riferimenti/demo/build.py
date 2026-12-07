# Costruisce demo/index.html: incorpora librerie, CSS di chessground, dati partita e aperture.
import re
s=open('index.src.html').read()
nm='/home/user/scacchiera-personale/node_modules/chessground/assets/'
css=open(nm+'chessground.base.css').read()+open(nm+'chessground.cburnett.css').read()
s=s.replace('<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/chessground@9.2.1/assets/chessground.base.css">\n<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/chessground@9.2.1/assets/chessground.cburnett.css">','<style>/* chessground 9.2.1 (GPL-3.0) */\n'+css+'</style>')
old=s[s.index('let Chessground = null'):s.index('/* ---------- icone')]
s=s.replace(old,"const Chessground = window.LIB?.Chessground || null, Chess = window.LIB?.Chess || null;\n\n")
lib=open('/tmp/claude-0/s/218792364819/scratchpad/lib.min.js').read()
s=s.replace('<script type="module">','<script>/* chessground 9.2.1 (GPL-3.0) + chess.js 1.4.0 (BSD-2) */\n'+lib+'</script>\n<script type="module">')
s=s.replace('__GAME__',open('/tmp/claude-0/s/218792364819/scratchpad/sf/g24c.json').read().strip())
ap=open('aperture.js').read()
ap=ap[ap.index('['):ap.rindex(']')+1]
s=s.replace('__APERTURE__',ap)
assert 'jsdelivr' not in s and '__' not in re.sub(r'__filename|__proto__','',s.split('<script type="module">')[1])
open('index.html','w').write(s)
print(len(s))
