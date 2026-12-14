// Builds src/generated/content.json from the hand-edited files in /content,
// and copies stroke-order data for every character into public/strokes/.
// Runs automatically before `npm run dev` and `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pinyin } from 'pinyin-pro';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const contentDir = path.join(root, 'content');
const outFile = path.join(root, 'src/generated/content.json');
const strokesOut = path.join(root, 'public/strokes');
const strokesSrc = path.dirname(require.resolve('hanzi-writer-data/package.json'));

const HZ = /[一-鿿]/;
const MARKS = {
  ā: ['a', 1], á: ['a', 2], ǎ: ['a', 3], à: ['a', 4],
  ē: ['e', 1], é: ['e', 2], ě: ['e', 3], è: ['e', 4],
  ī: ['i', 1], í: ['i', 2], ǐ: ['i', 3], ì: ['i', 4],
  ō: ['o', 1], ó: ['o', 2], ǒ: ['o', 3], ò: ['o', 4],
  ū: ['u', 1], ú: ['u', 2], ǔ: ['u', 3], ù: ['u', 4],
  ǖ: ['v', 1], ǘ: ['v', 2], ǚ: ['v', 3], ǜ: ['v', 4], ü: ['v', 0],
};

/** Teacher's pinyin → array of {letter, tone} (tone 0 = none on that letter). */
function letters(py) {
  const out = [];
  for (const ch of py.toLowerCase().normalize('NFC')) {
    if (MARKS[ch]) out.push({ c: MARKS[ch][0], t: MARKS[ch][1] });
    else if (/[a-z]/.test(ch)) out.push({ c: ch, t: 0 });
  }
  return out;
}

const warnings = [];

/**
 * Syllables for a hanzi string, aligned with the teacher's pinyin when given.
 * Each syllable: { l: letters, t: accepted tones (empty = any tone, for neutral) }.
 */
function syllables(hz, teacherPy) {
  const clean = hz.replace(/[^一-鿿]/g, '');
  const a = pinyin(clean, { type: 'array', toneType: 'num' });
  const b = pinyin(clean, { type: 'array', toneType: 'num', toneSandhi: false });
  let syl = a.map((s, i) => {
    const m = s.match(/^([a-zü]+)(\d)$/);
    const l = m ? m[1].replace('ü', 'v') : s;
    const t1 = m ? +m[2] : 0;
    const t2 = +(b[i].match(/(\d)$/)?.[1] ?? 0);
    return { l, tones: new Set([t1, t2]), ch: clean[i] };
  });
  if (teacherPy) {
    const tl = letters(teacherPy);
    const flat = tl.map((x) => x.c).join('');
    // erhua: 哪儿 nǎr → merge 儿 into the previous syllable as "r"
    let joined = syl.map((s) => s.l).join('');
    if (joined !== flat) {
      const merged = [];
      for (const s of syl) {
        if (s.ch === '儿' && merged.length) { merged[merged.length - 1].l += 'r'; continue; }
        merged.push(s);
      }
      if (merged.map((s) => s.l).join('') === flat) syl = merged;
      joined = syl.map((s) => s.l).join('');
    }
    if (joined !== flat) {
      // a character with several readings (了 le/liǎo, 行 háng/xíng): pick the reading the teacher used
      let rest = flat;
      const picked = [];
      for (const ch of clean) {
        const cands = pinyin(ch, { multiple: true, type: 'array', toneType: 'num' })
          .map((s) => s.replace(/\d$/, '').replace('ü', 'v'));
        const hit = cands.sort((x, y) => y.length - x.length).find((c) => rest.startsWith(c));
        if (!hit) { picked.length = 0; break; }
        picked.push({ l: hit, tones: new Set(), ch });
        rest = rest.slice(hit.length);
      }
      if (picked.length === clean.length && !rest) { syl = picked; joined = flat; }
    }
    if (joined === flat) {
      let pos = 0;
      for (const s of syl) {
        const seg = tl.slice(pos, pos + s.l.length);
        pos += s.l.length;
        const t = seg.find((x) => x.t)?.t ?? 0;
        s.tones.add(t);
      }
    } else {
      warnings.push(`pinyin mismatch for ${hz}: teacher "${teacherPy}" vs ${joined}`);
    }
  }
  return syl.map((s) => ({ l: s.l, t: s.tones.has(0) ? [] : [...s.tones].sort() }));
}

/** Per-character display pinyin (tone marks) for showing pinyin above characters. */
function displayPy(text) {
  const out = [];
  const arr = pinyin(text, { type: 'array', toneType: 'symbol', nonZh: 'consecutive' });
  // pinyin-pro returns one entry per hanzi, and groups non-hanzi runs; rebuild per char
  let i = 0;
  for (const piece of arr) {
    if (i < text.length && HZ.test(text[i])) { out.push(piece); i++; }
    else { for (const _ of piece) { out.push(''); i++; } }
  }
  while (out.length < text.length) out.push('');
  return out;
}

const lessons = fs.readdirSync(path.join(contentDir, 'lessons'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(contentDir, 'lessons', f), 'utf8')))
  .sort((x, y) => x.num - y.num);
const topics = JSON.parse(fs.readFileSync(path.join(contentDir, 'topics.json'), 'utf8'));

const chars = new Set();
const pyDict = {};
const addText = (t) => {
  if (!t) return;
  for (const c of t) if (HZ.test(c)) chars.add(c);
  const clean = t.replace(/[_{}]/g, '');
  if (!pyDict[clean]) pyDict[clean] = displayPy(clean).join(' ');
};

const addWord = (w) => { w.syl = syllables(w.hz, w.py); addText(w.hz); };

for (const l of lessons) {
  addText(l.title);
  l.words.forEach(addWord);
  l.supplementary.forEach(addWord);
  l.pinyinSentences.forEach((s) => { s.syl = syllables(s.hz, s.py); addText(s.hz); });
  l.strokeChars.forEach((c) => chars.add(c));
  l.fillChar.forEach((f) => { f.options.forEach(addText); addText(f.before + f.answer + f.after); });
  l.pinyinOrder.forEach((p) => { addText(p.chars); p.answers.forEach(addText); });
  l.rearrange.forEach((r) => { r.parts.forEach(addText); r.answers.forEach(addText); });
  if (l.chooseWord) { l.chooseWord.bank.forEach(addText); l.chooseWord.items.forEach((i) => addText(i.text.replace('_', i.answer))); }
  l.dialogues.forEach((d) => {
    d.lines.forEach((ln) => {
      ln.text.split(/[_{}]/).forEach(addText);
    });
    d.answers.forEach((a) => addText(a.replace(/……/g, '')));
  });
}
for (const t of topics) { addText(t.title); t.words.forEach(addWord); }
// numbers 0–99 and common UI characters
'零一二三四五六七八九十百幺两'.split('').forEach((c) => chars.add(c));

fs.mkdirSync(strokesOut, { recursive: true });
const missing = [];
for (const c of chars) {
  const src = path.join(strokesSrc, `${c}.json`);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(strokesOut, `${c}.json`));
  else missing.push(c);
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ lessons, topics, py: pyDict, strokeChars: [...chars].filter((c) => !missing.includes(c)) }));

console.log(`content: ${lessons.length} lessons, ${topics.length} topics, ${chars.size} characters`);
if (missing.length) console.log(`no stroke data for: ${missing.join(' ')}`);
for (const w of warnings) console.log('warn:', w);
