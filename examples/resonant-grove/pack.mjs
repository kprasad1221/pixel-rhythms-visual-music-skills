// One optional dev dependency. The resulting pages work offline.
import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const here=import.meta.url
const read=path=>readFile(new URL(path,here),'utf8')
const license=await read('../../LICENSE')+'\n'+await read('vendor/LICENSE-three.txt')
for(const [template,entry,name] of [
  ['index','grove','Resonant-Grove'],['workshop','workshop','Grove-Workshop']
]){
  const page=(await read(template+'.html')).replace('href="./">Play the Grove','href="https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/tree/main/examples/resonant-grove">Grove on GitHub')
  const tag='<script type="module" src="'+entry+'.mjs"></script>'
  if(!page.includes(tag))throw Error('Missing entry point')
  const result=await build({
    entryPoints:[fileURLToPath(new URL(entry+'.mjs',here))],bundle:true,write:false,
    format:'iife',minify:true,legalComments:'inline',target:'es2022',charset:'utf8'
  })
  const code=result.outputFiles[0].text
  if(/<\/script/i.test(code))throw Error('Unexpected embedded end tag')
  const output=page.replace(tag,()=>'<script>\n/*\n'+license+'*/\n'+code+'\n</script>')
  await writeFile(new URL(name+'.html',here),output)
}
