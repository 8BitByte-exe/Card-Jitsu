# Builds index.html (the file GitHub Pages serves) from src/ and vendor/.
import re,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
shell=open('src/shell.html').read()
js=''.join(open(p).read()+'\n' for p in ('src/'+f for f in ('data.js','rules.js','art.js','av.js','ui.js','mp.js')))
peer=open('vendor/peerjs.min.js').read()
qr=open('vendor/qrcode.js').read()
assert '</script' not in qr.lower()
assert '</script' not in peer.lower() and '</script' not in js.lower()
# hoist head material out of the shell
title=re.search(r'<title>.*?</title>',shell).group(0)
link=re.findall(r'<link[^>]*>',shell)
style=re.search(r'<style>.*?</style>',shell,re.S).group(0)
body=shell
for x in [title,style]+link: body=body.replace(x,'',1)
body=re.sub(r'<meta name="claude:[^>]*>\n?','',body)
desc='A card duelling game in a lantern-lit dojo. Fire beats snow, snow beats water, water beats fire. Play the computer, challenge Sensei, share one device, or cast to a TV and duel a friend with each player holding their cards on their own phone.'
head=('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
 '<meta name="theme-color" content="#2a150f">\n'+title+'\n<meta name="description" content="'+desc+'">\n'
 +'\n'.join(link)+'\n'
 '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>\n'
 +style+'\n</head>\n<body>\n')
out=head+body+'\n<script>\n/* PeerJS 1.5.4 (MIT), bundled so the page works without a script CDN */\n'+peer+'\n</script>\n<script>\n/* qrcode-generator 2.0.4 (c) Kazuhiko Arase, MIT */\n'+qr+'\n</script>\n<script>\n(()=>{\n'+js+'})();\n</script>\n</body>\n</html>\n'
open('index.html','w').write(out);print(len(out))
