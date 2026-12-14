# Hanzi Quest 汉字大冒险

A study site for **LPC2107** (Lessons 1–6 plus the 7 topic vocab decks). Stroke order, pinyin, vocab, missing characters,
sentence order, dialogues, numbers, listening and speaking, plus a mock test with the same sections as the real exam
(A, B1, B2, C, D). Mao Mao the red panda keeps you company.

Built with React + Vite + TypeScript, works offline as an installable app (PWA), and syncs progress through Supabase.

---

## 1. Run it on your laptop

```bash
npm install
npm run dev          # http://localhost:5173
```

Everything works without an account (progress is saved in the browser). To turn on login and sync, do step 2 first and
put your keys in `.env.local` (copy `.env.example`).

## 2. Set up Supabase (free)

1. Create a project at https://supabase.com → **New project**.
2. **SQL Editor → New query**, paste all of `supabase/schema.sql`, press **Run**. (It's safe to run again later.)
3. **Authentication → URL Configuration**
   - **Site URL**: your Vercel URL, e.g. `https://hanzi-quest.vercel.app`
   - **Redirect URLs**: add `https://hanzi-quest.vercel.app/**` and `http://localhost:5173/**`
4. **Authentication → Sign In / Providers → Email**: keep *Email* on. Magic link works out of the box.
5. **Project Settings → API**: copy the **Project URL** and the **anon public** key.

> Supabase's built-in email sender only allows a few emails per hour. That's fine for you, but if many classmates sign
> up at once, add your own SMTP (e.g. Resend, Brevo, both have free tiers) under **Authentication → Emails → SMTP Settings**.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. On https://vercel.com → **Add New → Project** → pick the repo. Vercel detects Vite automatically.
3. **Environment Variables**: add
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key
4. **Deploy**. Then put the final URL into Supabase's Site URL / Redirect URLs (step 2.3).

`vercel.json` already sends every page route to `index.html`, so refreshing on `/lesson/l3` works.

---

## What's inside

| Feature | Where |
|---|---|
| Practise by lesson, section by section like the workbook (A 生词 … I 说) | `/learn`, `/lesson/l1` … |
| Practise by skill, across lessons or one lesson/topic | `/skills` |
| Flashcards with spaced repetition (Again / Hard / Good / Easy) | `/cards` |
| Mock test: A stroke order, B1 numbers, B2 missing character, C number the words, D dialogues | `/mock` |
| Mistakes review: get it right twice in a row to clear it | `/mistakes` |
| Weekly XP leaderboard, classes with join codes, friends by code | `/friends` |
| English / 中文 menus, sound, pinyin on/off, daily goal | `/settings` |

**Answering:** type with your Chinese keyboard, tap tiles/options, or handwrite in a 田字格 grid (each stroke is
checked). Pinyin accepts `nǐ hǎo` or `ni3 hao3`; neutral-tone syllables accept any tone, and 不/一 accept both the
dictionary tone and the changed tone. Dialogue answers accept several correct versions, ignore punctuation, and if
the checker misses a right answer you can press **I was right**.

**Game bits:** 5 hearts per round, XP (+10, combo bonus, hints cost 3), levels, streaks, combo counter, sounds,
confetti. Run out of hearts → get 3 right in a quick review of your mistakes to refill.

**Audio:** uses the browser's Chinese voice for now. If a device has no Chinese voice (some Android phones / Windows
without the Chinese language pack), audio stays silent; Settings shows whether a voice was found. To switch to MP3s
later, put files in `public/audio/<text>.mp3` and set `USE_AUDIO_FILES = true` in `src/lib/audio.ts`.

**Speaking:** uses the browser's speech recognition (Chrome / Edge, needs internet). It checks that the right words
were heard, matched by sound, so homophones like 他/她 count. It can't grade tones.

**Offline:** after the first visit, everything except login, leaderboard and speech checking works offline. Answers
made offline are saved on the device and uploaded when you're back online.

---

## Adding or fixing content

All lesson content is plain JSON you can edit:

```
content/
  lessons/l1.json … l6.json   ← one file per lesson
  topics.json                 ← topic vocab decks
```

Add `l7.json` (copy `l6.json` as a template) and it appears automatically. On `npm run dev` / `npm run build`,
`scripts/build-content.mjs` adds pinyin data for answer checking and copies stroke-order data for every character
into `public/strokes/`. Run `npm run content` to rebuild by hand and see warnings.

Lesson fields:

| Field | Example | Used for |
|---|---|---|
| `words`, `supplementary` | `{ "hz": "你们", "py": "nǐmen", "en": "you (plural)" }` | vocab, meanings, pinyin, listening, B2 |
| `pinyinSentences` | `{ "hz": "你们好！", "py": "Nǐmen hǎo!" }` | write the pinyin |
| `strokeChars` | `["你", "好"]` | stroke order |
| `fillChar` | `{ "before": "什", "after": "", "py": "me", "options": ["幺","么"], "answer": "么" }` | complete the character |
| `pinyinOrder` | `{ "py": "Nǐ xué Yīngyǔ ma?", "chars": "英语你吗学", "end": "？", "answers": ["你学英语吗"] }` | 按拼音组句 |
| `rearrange` | `{ "parts": ["都","他们","好","很","也"], "end": "。", "answers": ["他们也都很好"] }` | 词句重组, mock C |
| `chooseWord` | `{ "bank": [...], "items": [{ "text": "他_张。", "answer": "姓" }] }` | 选词填空 |
| `dialogues` | `{ "lines": [{ "sp": "A", "text": "_？" }, { "sp": "B", "text": "我很好。" }], "answers": ["你好吗"] }` | 会话, mock D |

In dialogues, `_` is the blank. `{…}` shows another blank already filled in. In `answers`, `……` means "anything here",
e.g. `我是……人` accepts 我是马来西亚人.

### Where the content came from

- Vocab, pinyin and meanings: the *shengci yisi* PDFs (the teacher's own pinyin is used for checking).
- Exercises: the workbook (Lessons 1–5). Answers: the teacher's answer-key PDFs, with a few extra correct
  variations added (for example 你 / 您).
- **Lesson 6** workbook pages weren't in the scan, so its exercises were rebuilt from the Lesson 6 answer key. The
  answers are the teacher's, but the dialogue prompts, the 选词填空 sentences and the word splits for 词句重组 were
  written to fit them. Check them against your workbook and edit `content/lessons/l6.json` if they differ.
- Reading-comprehension sections (Lesson 5 G/H, Lesson 6 F/G) need the textbook passages, so they're not included.
- Topic decks: the 7 topic slide decks. The *place* deck shows 超店; the app uses 超市 (supermarket).

---

## Project layout

```
src/
  lib/          content, question generators, answer checking, pinyin, numbers, store (offline state), sync,
                Supabase client, spaced repetition, sounds + voice, speech recognition, English/Chinese strings
  components/   Round (game engine), QuestionView (all answer types), Stroke (Hanzi Writer + 田字格), Mascot, Layout
  pages/        Home, Learn/Lesson/Topic, Skills/Play, Cards, Mock, Mistakes, Friends, Settings/Login
supabase/schema.sql   tables, row-level security, leaderboard and class/friend functions
scripts/build-content.mjs
```

Database: `attempts` (every answer, id made on the device so offline answers never duplicate), `item_progress`
(flashcard schedule + mistakes), `profiles`, `classes`, `class_members`, `friendships`. Row-level security means each
person can only read and write their own answers and progress; names and streaks are visible only to friends and
classmates.

Stroke data: [Hanzi Writer](https://hanziwriter.org) / Make Me a Hanzi (Arphic Public License).
# hanzi-quest
