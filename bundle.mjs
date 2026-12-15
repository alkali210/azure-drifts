// Make a single-file desktop copy alongside the usual web build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, basename } from 'node:path'

const art = {}
for (const file of readdirSync('dist/art')) {
  const ext = extname(file)
  art[basename(file, ext)] =
    'data:image/' + ext.slice(1) + ';base64,' + readFileSync('dist/art/' + file).toString('base64')
}
const read = (file) => readFileSync('dist/' + file, 'utf8')
const license = readFileSync('node_modules/three/LICENSE', 'utf8')
writeFileSync('dist/three-LICENSE.txt', license)
const html = read('index.html')
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
    (_, file) => '<style>' + read(file) + '</style>',
  )
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script type="module">window.azureArt=' +
      JSON.stringify(art) +
      ';\n' +
      read(file).replaceAll('</script', '<\\/script') +
      '</script>',
  )
if (!html.includes('window.azureArt=') || !html.includes('<style>'))
  throw Error('Expected a Vite JS and CSS bundle')
writeFileSync('Azure-Drifts.html', html + '\n<!--\n' + license + '\n-->\n')
