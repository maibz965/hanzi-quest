// After `vite build --mode artifact`: put all stroke files into one JSON and tidy index.html
// so the preview can be published as a claude.ai artifact.
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const out = path.join(root, 'dist-artifact')
const dir = path.join(out, 'strokes')
const all = {}
for (const f of fs.readdirSync(dir)) all[path.basename(f, '.json')] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
fs.writeFileSync(path.join(out, 'strokes-all.json'), JSON.stringify(all))
fs.rmSync(dir, { recursive: true })
let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
html = html
  .replace('href="/icon.svg"', 'href="icon.svg"')
  .replace(/<link rel="apple-touch-icon"[^>]*>\s*/, '')
  .replace('</title>', '</title>\n    <meta name="claude:search" content="A playful study app for beginner Mandarin (LPC2107 Lessons 1–6). Practise stroke order in a grid, pinyin with tones, vocab, missing characters, sentence order, dialogues, numbers, listening and flashcards, plus a mock test. Dark red and gold design with a red panda mascot, hearts, XP and streaks, like Duolingo for Chinese characters." />')
fs.writeFileSync(path.join(out, 'index.html'), html)
console.log(`preview: ${Object.keys(all).length} characters bundled`)
