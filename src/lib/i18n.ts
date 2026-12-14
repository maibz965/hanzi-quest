import { useStore } from './store'

const en = {
  'app.name': 'Hanzi Quest',
  'nav.home': 'Home', 'nav.learn': 'Learn', 'nav.skills': 'Skills', 'nav.cards': 'Cards', 'nav.test': 'Mock test',
  'nav.mistakes': 'Mistakes', 'nav.friends': 'Friends', 'nav.settings': 'Settings', 'nav.me': 'Me',

  'home.hi': 'Hi, {name}!', 'home.hiGuest': 'Hi there!', 'home.streak': 'day streak', 'home.goal': 'Daily goal',
  'home.goalDone': 'Goal done today 🎉', 'home.goalLeft': '{n} more to reach your goal',
  'home.continue': 'Continue', 'home.start': 'Start Lesson 1', 'home.progress': 'Progress',
  'home.weak': 'Weak words today', 'home.noWeak': 'No mistakes or due cards. Nice!', 'home.reviewMistakes': 'Review {n} mistakes',
  'home.dueCards': '{n} flashcards due', 'home.level': 'Level {n}', 'home.xpToNext': '{a} / {b} XP', 'home.quick': 'Quick practice',
  'home.weekXp': 'XP this week', 'home.mascotIdle': "Let's learn some Chinese!", 'home.mascotStreak': 'Keep the streak going!',
  'home.signInSync': 'Sign in to sync your progress across devices',

  'learn.title': 'Lessons', 'learn.topics': 'Topic vocab', 'learn.words': '{n} words', 'learn.rebuilt': 'Rebuilt from the answer key',
  'lesson.goals': 'In this lesson', 'lesson.sections': 'Practice by section', 'lesson.all': 'Mix everything', 'lesson.vocab': 'Vocabulary',
  'lesson.supp': 'Supplementary words', 'lesson.items': '{n} items',

  'sec.words': '生词 New words', 'sec.pinyin': '拼音 Write the pinyin', 'sec.stroke': '笔顺 Stroke order',
  'sec.completeChar': '写汉字 Complete the character', 'sec.rearrange': '词句重组 Rearrange sentences',
  'sec.chooseWord': '选词填空 Choose the word', 'sec.dialogue': '会话 Complete the dialogue',
  'sec.listening': '听 Listening', 'sec.speaking': '说 Speaking',

  'skill.meaning': 'Word meanings', 'skill.wordPinyin': 'Word pinyin', 'skill.sentencePinyin': 'Sentence pinyin',
  'skill.stroke': 'Stroke order', 'skill.numbers': 'Numbers 0–99', 'skill.completeChar': 'Complete the character',
  'skill.rearrange': 'Rearrange sentences', 'skill.chooseWord': 'Choose the word', 'skill.dialogue': 'Complete the dialogue',
  'skill.listening': 'Listening', 'skill.speaking': 'Speaking',
  'skills.title': 'Practise by skill', 'skills.from': 'Questions from', 'skills.allLessons': 'All lessons',

  'round.size': 'How many questions?', 'round.start': 'Start', 'round.check': 'Check', 'round.continue': 'Continue',
  'round.skip': 'Skip', 'round.hint': 'Hint −3', 'round.correct': 'Correct!', 'round.wrong': 'Not quite',
  'round.answer': 'Answer', 'round.why': 'Why', 'round.markRight': 'I was right', 'round.quit': 'Quit',
  'round.quitConfirm': 'Quit this round? Your answers so far are saved.', 'round.quitAgain': 'Tap ✕ again to quit. Your answers so far are saved.',
  'round.quitAgainMock': 'Tap ✕ again to leave the test.', 'round.done': 'Round complete!',
  'round.score': '{a} of {b} right', 'round.xp': '+{n} XP', 'round.bestCombo': 'Best combo', 'round.again': 'Practise again',
  'round.home': 'Back home', 'round.retryLater': 'This one comes back later', 'round.combo': 'combo',
  'round.outOfHearts': 'Out of hearts!', 'round.earnHearts': 'Get {n} right in a quick review to refill your hearts.',
  'round.earnStart': 'Earn hearts', 'round.endRound': 'End round', 'round.refill': 'Hearts refilled! Back to the round.',
  'round.reviewMode': 'Heart refill', 'round.empty': 'Nothing to practise here yet.', 'round.levelUp': 'Level up! You reached level {n}',
  'round.selfMarked': 'Marked as right', 'round.yourAnswer': 'Your answer',

  'q.meaning': 'What does this mean?', 'q.pickHanzi': 'Which word means this?', 'q.writePinyin': 'Write the pinyin',
  'q.writePinyinSentence': 'Write the pinyin of this sentence', 'q.completeChar': 'Write the missing character',
  'q.completeWord': 'Write the missing character of this word', 'q.pinyinOrder': 'Arrange the characters to match the pinyin',
  'q.rearrange': 'Put the words in the right order', 'q.rearrangeNumbered': 'Write the numbers in the right order',
  'q.chooseWord': 'Choose the right word for the blank', 'q.dialogue': 'Complete the dialogue', 'q.numToChinese': 'Write this number in Chinese',
  'q.chineseToNum': 'Write this number in digits', 'q.roomNumber': 'Write this room number in Chinese (digit by digit)',
  'q.phoneNumber': 'Write this phone number in digits', 'q.listen': 'Listen and pick the pinyin', 'q.speak': 'Read this aloud',
  'q.stroke.trace': 'Trace the character, stroke by stroke', 'q.stroke.memory': 'Write the character from memory',
  'q.stroke.sequence': 'Put the stroke-by-stroke stages in order', 'q.stroke.watch': 'Watch, then answer: how many strokes?',

  'input.type': 'Type', 'input.tiles': 'Tap', 'input.draw': 'Write', 'input.typeHanzi': 'Type in Chinese…',
  'input.typePinyin': 'nǐ hǎo  or  ni3 hao3', 'input.typeDigits': 'Type the digits', 'input.clear': 'Clear', 'input.undo': 'Undo',
  'input.tones': 'Tone', 'input.drawChar': 'Character {a} of {b}', 'input.drawHint': 'Write in the grid. A hint appears after 2 wrong strokes.',
  'input.imeTip': 'Use your Chinese (pinyin) keyboard.',

  'stroke.watch': 'Watch', 'stroke.strokes': '{n} strokes', 'stroke.tapStages': 'Tap the stages in order, from first stroke to full character',
  'stroke.mistakes': '{n} wrong strokes', 'stroke.redo': 'Try again', 'stroke.done': 'Done',

  'speak.tap': 'Tap the mic and read aloud', 'speak.listening': 'Listening…', 'speak.heard': 'I heard', 'speak.again': 'Try again',
  'speak.unsupported': 'Speech checking needs Chrome or Edge. You can still listen, read aloud and mark yourself.',
  'speak.iSaidIt': 'I said it', 'speak.noSpeech': "Didn't catch that. Try again closer to the mic.", 'speak.denied': 'Microphone access was blocked.',
  'speak.listen': 'Listen',

  'cards.title': 'Flashcards', 'cards.due': '{n} due', 'cards.new': '{n} new', 'cards.deck': 'Deck', 'cards.allDecks': 'All words',
  'cards.flip': 'Tap to flip', 'cards.again': 'Again', 'cards.hard': 'Hard', 'cards.good': 'Good', 'cards.easy': 'Easy',
  'cards.done': 'All caught up for this deck!', 'cards.studyNew': 'Learn {n} new cards', 'cards.start': 'Start reviewing',
  'cards.days': '{n}d', 'cards.now': 'now',

  'mock.title': 'Mock test', 'mock.desc': 'Same sections as the real test: A stroke order, B1 numbers, B2 missing character, C sentence order, D dialogues. No hearts and no marks, just practice. You see the answers at the end.',
  'mock.lessons': 'Lessons to include', 'mock.start': 'Start mock test', 'mock.section': 'Section {s}', 'mock.finish': 'Finish test',
  'mock.review': 'Review your answers', 'mock.next': 'Next', 'mock.secA': 'A · Stroke order', 'mock.secB1': 'B1 · Write the numbers',
  'mock.secB2': 'B2 · Complete the word', 'mock.secC': 'C · Sentence order', 'mock.secD': 'D · Dialogues', 'mock.right': 'right', 'mock.wrongTag': 'check',

  'mistakes.title': 'Mistakes', 'mistakes.desc': 'Questions you got wrong. Get one right twice in a row here to clear it.',
  'mistakes.none': 'No mistakes saved. Go practise!', 'mistakes.start': 'Review {n} mistakes', 'mistakes.count': 'wrong {n}×',

  'friends.title': 'Friends & leaderboard', 'friends.signIn': 'Sign in to join a class, add friends and see the leaderboard.',
  'friends.board': 'This week', 'friends.boardFriends': 'Friends', 'friends.resets': 'Resets every Monday',
  'friends.classes': 'Classes', 'friends.createClass': 'Create a class', 'friends.className': 'Class name, e.g. LPC2107 G3',
  'friends.joinClass': 'Join with a code', 'friends.code': 'Code', 'friends.join': 'Join', 'friends.create': 'Create',
  'friends.leave': 'Leave', 'friends.myCode': 'Your friend code', 'friends.add': 'Add a friend by code', 'friends.send': 'Send',
  'friends.requests': 'Friend requests', 'friends.accept': 'Accept', 'friends.decline': 'Decline', 'friends.list': 'Your friends',
  'friends.pending': 'Request sent', 'friends.empty': 'No one here yet.', 'friends.shareCode': 'Share this code so classmates can join',
  'friends.offline': "You're offline. Social features need the internet.", 'friends.you': 'you', 'friends.dayStreak': '🔥 {n}',
  'friends.notConfigured': "Accounts aren't set up yet. Add your Supabase keys (see README).",

  'settings.title': 'Settings', 'settings.lang': 'Language', 'settings.goal': 'Daily goal (questions)', 'settings.sound': 'Sound effects',
  'settings.pinyin': 'Show pinyin above characters', 'settings.round': 'Default round size', 'settings.input': 'Default way to answer',
  'settings.account': 'Account', 'settings.name': 'Display name', 'settings.save': 'Save', 'settings.signOut': 'Sign out',
  'settings.signIn': 'Sign in', 'settings.sync': 'Sync now', 'settings.synced': 'Synced', 'settings.syncing': 'Syncing…',
  'settings.offline': 'Offline. Will sync when back online.', 'settings.syncError': "Couldn't sync, will retry.",
  'settings.pendingN': '{n} answers waiting to upload', 'settings.voice': 'Chinese voice',
  'settings.noVoice': 'No Chinese voice found on this device. Audio may not work. On Android, install Google TTS Chinese voice; on Windows, add the Chinese language pack.',
  'settings.install': 'Install as an app', 'settings.installHelp': 'In Chrome: menu ⋮ → Install app / Add to Home screen. On iPhone Safari: Share → Add to Home Screen.',
  'settings.reset': 'Clear data on this device', 'settings.resetAgain': 'Tap again to clear', 'settings.resetConfirm': 'Clear all progress saved on this device? Synced progress stays in your account.',
  'settings.voiceOk': 'Found', 'settings.saved': 'Saved',

  'login.title': 'Sign in', 'login.desc': "Enter your email and we'll send you a sign-in link. No password needed.",
  'login.email': 'you@student.upm.edu.my', 'login.send': 'Send magic link', 'login.sent': 'Check your email and tap the link. You can close this page.',
  'login.guest': 'Keep practising without an account', 'login.needOnline': 'You need internet to sign in the first time.',

  'tip.yeDou': '也 comes before 都: 也都 (“also all”).', 'tip.yeDouBeforeVerb': '也 and 都 go right before the verb.',
  'tip.ma': '吗 goes at the very end to make a yes/no question.', 'tip.bu': '不 goes right before the verb or adjective it negates.',
  'tip.zai': '在 + place comes before the verb: 在北京学习, 在医院工作.',
  'tip.questionWord': 'Question words (什么, 哪, 谁, 几, 多少) sit where the answer would go; no 吗 needed.',
  'tip.de': '的 links owner and thing: 我的手机, 卡伦的爸爸.', 'tip.measure': 'Number + measure word + noun: 三口人, 一个弟弟.',
  'tip.yao': 'In room and phone numbers, 1 is usually read 幺 (yāo). Both 一 and 幺 are accepted.',

  'common.offline': 'Offline', 'common.loading': 'Loading…', 'common.back': 'Back', 'common.close': 'Close', 'common.or': 'or',
} as const

type Key = keyof typeof en

const zh: Partial<Record<Key, string>> = {
  'app.name': '汉字大冒险',
  'nav.home': '首页', 'nav.learn': '课文', 'nav.skills': '技能', 'nav.cards': '卡片', 'nav.test': '模拟考试',
  'nav.mistakes': '错题', 'nav.friends': '朋友', 'nav.settings': '设置', 'nav.me': '我',
  'home.hi': '你好，{name}！', 'home.hiGuest': '你好！', 'home.streak': '天连续', 'home.goal': '每日目标',
  'home.goalDone': '今天的目标完成了 🎉', 'home.goalLeft': '还差 {n} 题', 'home.continue': '继续', 'home.start': '开始第一课',
  'home.progress': '学习进度', 'home.weak': '今天要复习', 'home.noWeak': '没有错题，也没有要复习的卡片。很好！',
  'home.reviewMistakes': '复习 {n} 道错题', 'home.dueCards': '{n} 张卡片要复习', 'home.level': '第 {n} 级', 'home.quick': '快速练习',
  'home.weekXp': '本周经验', 'home.mascotIdle': '我们来学中文吧！', 'home.mascotStreak': '继续保持！', 'home.signInSync': '登录后可以在不同设备同步进度',
  'learn.title': '课文', 'learn.topics': '主题词汇', 'learn.words': '{n} 个词', 'learn.rebuilt': '根据答案重新整理',
  'lesson.goals': '本课内容', 'lesson.sections': '分部分练习', 'lesson.all': '综合练习', 'lesson.vocab': '生词', 'lesson.supp': '补充生词', 'lesson.items': '{n} 题',
  'sec.words': '生词', 'sec.pinyin': '写拼音', 'sec.stroke': '笔顺', 'sec.completeChar': '写汉字', 'sec.rearrange': '词句重组',
  'sec.chooseWord': '选词填空', 'sec.dialogue': '完成会话', 'sec.listening': '听力', 'sec.speaking': '口语',
  'skill.meaning': '词义', 'skill.wordPinyin': '词语拼音', 'skill.sentencePinyin': '句子拼音', 'skill.stroke': '笔顺',
  'skill.numbers': '数字 0–99', 'skill.completeChar': '写汉字', 'skill.rearrange': '词句重组', 'skill.chooseWord': '选词填空',
  'skill.dialogue': '完成会话', 'skill.listening': '听力', 'skill.speaking': '口语',
  'skills.title': '按技能练习', 'skills.from': '题目范围', 'skills.allLessons': '全部课文',
  'round.size': '做几题？', 'round.start': '开始', 'round.check': '检查', 'round.continue': '继续', 'round.skip': '跳过',
  'round.hint': '提示 −3', 'round.correct': '对了！', 'round.wrong': '不太对', 'round.answer': '答案', 'round.why': '为什么',
  'round.markRight': '我答对了', 'round.quit': '退出', 'round.quitConfirm': '要退出吗？已经回答的会保存。', 'round.quitAgain': '再点一次 ✕ 退出。已经回答的会保存。', 'round.quitAgainMock': '再点一次 ✕ 离开考试。', 'round.done': '完成！',
  'round.score': '答对 {a} / {b}', 'round.bestCombo': '最高连对', 'round.again': '再练一次', 'round.home': '回首页',
  'round.retryLater': '这题等一下会再出现', 'round.combo': '连对', 'round.outOfHearts': '没有心了！',
  'round.earnHearts': '快速复习答对 {n} 题就能补满心。', 'round.earnStart': '赚回心', 'round.endRound': '结束',
  'round.refill': '心补满了！继续吧。', 'round.reviewMode': '补心复习', 'round.empty': '这里还没有题目。', 'round.levelUp': '升级了！你到了第 {n} 级',
  'round.selfMarked': '已标为正确', 'round.yourAnswer': '你的答案',
  'q.meaning': '这是什么意思？', 'q.pickHanzi': '哪个词是这个意思？', 'q.writePinyin': '写出拼音', 'q.writePinyinSentence': '写出句子的拼音',
  'q.completeChar': '写出正确的汉字', 'q.completeWord': '写出这个词缺少的字', 'q.pinyinOrder': '按拼音组句',
  'q.rearrange': '词句重组', 'q.rearrangeNumbered': '按正确顺序写出号码', 'q.chooseWord': '选词填空', 'q.dialogue': '完成以下的短会话',
  'q.numToChinese': '用汉字写出这个数字', 'q.chineseToNum': '用阿拉伯数字写出来', 'q.roomNumber': '用汉字写出房间号（一个一个读）',
  'q.phoneNumber': '用数字写出电话号码', 'q.listen': '听一听，选出拼音', 'q.speak': '大声读出来',
  'q.stroke.trace': '描写这个字', 'q.stroke.memory': '默写这个字', 'q.stroke.sequence': '按笔画顺序排列', 'q.stroke.watch': '看笔顺，然后回答：几画？',
  'input.type': '打字', 'input.tiles': '点选', 'input.draw': '手写', 'input.typeHanzi': '用中文输入…', 'input.typeDigits': '输入数字',
  'input.clear': '清除', 'input.undo': '撤销', 'input.tones': '声调', 'input.drawChar': '第 {a} / {b} 个字',
  'input.drawHint': '在格子里写。错两笔后会有提示。', 'input.imeTip': '请用拼音输入法。',
  'stroke.watch': '看笔顺', 'stroke.strokes': '{n} 画', 'stroke.tapStages': '按顺序点选，从第一笔到完整的字', 'stroke.mistakes': '错了 {n} 笔',
  'stroke.redo': '再写一次', 'stroke.done': '完成',
  'speak.tap': '点麦克风，大声读', 'speak.listening': '正在听…', 'speak.heard': '听到', 'speak.again': '再试一次',
  'speak.unsupported': '语音检查需要 Chrome 或 Edge。你还是可以听、读，然后自己打分。', 'speak.iSaidIt': '我读了',
  'speak.noSpeech': '没听清楚，请靠近麦克风再试。', 'speak.denied': '麦克风被禁止了。', 'speak.listen': '听',
  'cards.title': '生词卡片', 'cards.due': '{n} 张要复习', 'cards.new': '{n} 张新卡', 'cards.deck': '卡组', 'cards.allDecks': '全部生词',
  'cards.flip': '点一下翻卡', 'cards.again': '重来', 'cards.hard': '难', 'cards.good': '好', 'cards.easy': '简单',
  'cards.done': '这组卡片都复习完了！', 'cards.studyNew': '学 {n} 张新卡', 'cards.start': '开始复习', 'cards.days': '{n}天', 'cards.now': '马上',
  'mock.title': '模拟考试', 'mock.desc': '和真正的考试一样：A 笔顺，B1 写数字，B2 写汉字，C 词句重组，D 会话。没有心，也不算分，只是练习。最后看答案。',
  'mock.lessons': '包括哪几课', 'mock.start': '开始模拟考试', 'mock.section': '第 {s} 部分', 'mock.finish': '交卷', 'mock.review': '检查答案',
  'mock.next': '下一题', 'mock.secA': 'A · 笔顺', 'mock.secB1': 'B1 · 写数字', 'mock.secB2': 'B2 · 写汉字', 'mock.secC': 'C · 词句重组', 'mock.secD': 'D · 会话',
  'mock.right': '对', 'mock.wrongTag': '看看',
  'mistakes.title': '错题', 'mistakes.desc': '你答错的题。在这里连续答对两次就会清除。', 'mistakes.none': '没有错题。去练习吧！',
  'mistakes.start': '复习 {n} 道错题', 'mistakes.count': '错 {n} 次',
  'friends.title': '朋友和排行榜', 'friends.signIn': '登录后可以加入班级、加朋友、看排行榜。', 'friends.board': '本周', 'friends.boardFriends': '朋友',
  'friends.resets': '每个星期一重新开始', 'friends.classes': '班级', 'friends.createClass': '创建班级', 'friends.className': '班级名字',
  'friends.joinClass': '用代码加入', 'friends.code': '代码', 'friends.join': '加入', 'friends.create': '创建', 'friends.leave': '退出',
  'friends.myCode': '你的朋友代码', 'friends.add': '用代码加朋友', 'friends.send': '发送', 'friends.requests': '好友请求',
  'friends.accept': '接受', 'friends.decline': '拒绝', 'friends.list': '你的朋友', 'friends.pending': '已发送', 'friends.empty': '还没有人。',
  'friends.shareCode': '把代码给同学，他们就能加入', 'friends.offline': '你现在离线。朋友功能需要网络。', 'friends.you': '你',
  'settings.title': '设置', 'settings.lang': '语言', 'settings.goal': '每日目标（题数）', 'settings.sound': '音效',
  'settings.pinyin': '在汉字上面显示拼音', 'settings.round': '每轮题数', 'settings.input': '默认回答方式', 'settings.account': '账号',
  'settings.name': '显示名字', 'settings.save': '保存', 'settings.signOut': '退出登录', 'settings.signIn': '登录', 'settings.sync': '现在同步',
  'settings.synced': '已同步', 'settings.syncing': '同步中…', 'settings.offline': '离线。上网后会自动同步。', 'settings.syncError': '同步失败，会再试。',
  'settings.pendingN': '{n} 个答案等待上传', 'settings.voice': '中文语音', 'settings.install': '安装成应用', 'settings.reset': '清除本设备的数据', 'settings.resetAgain': '再点一次清除',
  'settings.voiceOk': '有', 'settings.saved': '已保存',
  'login.title': '登录', 'login.desc': '输入邮箱，我们会发一个登录链接给你，不需要密码。', 'login.send': '发送登录链接',
  'login.sent': '请查看邮箱，点一下链接。', 'login.guest': '不登录，继续练习', 'login.needOnline': '第一次登录需要网络。',
  'common.offline': '离线', 'common.loading': '加载中…', 'common.back': '返回', 'common.close': '关闭', 'common.or': '或',
}

export type TKey = Key
export function translate(lang: 'en' | 'zh', key: string, vars?: Record<string, string | number>): string {
  let s: string = (lang === 'zh' ? (zh as Record<string, string>)[key] : undefined) ?? (en as Record<string, string>)[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v))
  return s
}

export function useT() {
  const lang = useStore((s) => s.settings.lang)
  return (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars)
}
