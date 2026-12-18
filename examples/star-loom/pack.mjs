// Build a portable HTML file from the exact modules used by the example.
// This small packer only handles the named imports in this study.
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const entry=new URL('index.html',import.meta.url)
const output=resolve(process.argv[2] || 'Star-Loom.html')
if (output===fileURLToPath(entry)) throw Error('Choose a different filename')
const seen=new Map(), chunks=[]
async function collect(url) {
  if(seen.has(url.href))return seen.get(url.href)
  let src=await readFile(url,'utf8')
  const imported=[...src.matchAll(/^import +\{(.+)\} +from +'(.+)'$/gm)]
  for(const [line,names,path] of imported) {
    const dep=await collect(new URL(path,url))
    src=src.replace(line,'const {'+names+'}='+dep)
  }
  const id='part'+seen.size
  seen.set(url.href,id)
  const exports=[...src.matchAll(/^export (?:function|class|const) (\w+)/gm)].map(m=>m[1])
  chunks.push('const '+id+'=(()=>{\n'+src.replace(/^export /gm,'')+'\nreturn {'+exports.join(',')+'}\n})()')
  return id
}
await collect(new URL('loom.mjs',entry))
const license=await readFile(new URL('../../LICENSE',entry),'utf8')
const page=(await readFile(entry,'utf8')).replace('<!doctype html>','<!doctype html>\n<!--\n'+license+'-->')
const tag='<script type="module" src="loom.mjs"></script>'
if (!page.includes(tag)) throw Error('No module tag')
await writeFile(output,page.replace(tag,()=>'<script type="module">\n'+chunks.join('\n')+'\n</script>'))
console.log(output)
