import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['main.js'], bundle: true, write: false, target: 'es2022',
  minify: true, format: 'iife', legalComments: 'inline',
})
const read = name => readFile(new URL(name, import.meta.url), 'utf8')
const styles = await read('style.css')
const html = (await read('template.html'))
  .replace('/* styles */', () => styles)
  .replace('/* game */', () => outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('<!-- license -->', '<!--\n' + await read('node_modules/three/LICENSE') + '\n-->')
await writeFile('index.html', html)
console.log('Built index.html · ' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB')
