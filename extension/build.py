from pathlib import Path
base=Path(__file__).parent
page=(base.parent/'index.html').read_text()
def between(a,b):
 return page.split(a,1)[1].split(b,1)[0]
code='(()=>{\nconst patterns='+between('const patterns=',', sample=')+';\n'
for name in ['turndown','turndown-plugin-gfm']:
 start='var TurndownService =' if name=='turndown' else 'var turndownPluginGfm ='
 code+=start+between(start,'</script>')+';\n'
code+='const wrap=s=>'+between('const wrap=s=>','mermaid.initialize({startOnLoad:false')
code+='function fromHTML(html){'+between('function fromHTML(html){','async function copyResult(')
code+=(base/'src/copy.js').read_text()+'\n})();\n'
(base/'content.js').write_text(code)
