import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const licenses = ['three', '@fontsource/pixelify-sans', '@fontsource/silkscreen']
  .map((pkg) => readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .concat(readFileSync('node_modules/midi-file/LICENSE.md', 'utf8'))
  .join('\n')

export default defineConfig({
  assetsInclude: ['**/*.mid'],
  plugins: [
    viteSingleFile(),
    {
      name: 'include-third-party-notices',
      enforce: 'post',
      transformIndexHtml(html) {
        return html.replace(
          '</body>',
          '<script type="text/plain" id="third-party-notices">' + licenses + '</script></body>',
        )
      },
    },
  ],
  base: './',
  build: { target: 'es2022' },
})
