import { chapters, chapterOf, comparisons } from './history.ts'
import { describe } from './summary.ts'
import { duet, example } from './interactions.ts'
import { stats } from './battle.ts'
import { boons, catalog, enemy, pairs, traits } from './catalog.ts'
import { cap, damageFor, onField, reward, waves, type Game } from './game.ts'
import { kinds, type Foe, type Kind, type Star } from './model.ts'
import { museum, parts, type ObjectKey } from './museum.ts'
import { icon, img, jobBadge, portrait, pronunciation, starRow } from './view.ts'

const clues: Record<Kind, string> = {
  jia: '没有长流，口沿立双柱，哪件酒器可用来温酒？',
  yue: '像大斧一样有宽刃，也能象征军权的是谁？',
  shao: '前端凹、后柄长，哪件器物能分汤？',
  mao: '锋尖顺着长柄向前，能直刺的兵器是哪件？',
  bo: '哪种悬挂敲击的青铜乐器下口平直？',
  gou: '以钩首扣住衣带，还用银丝装饰的是谁？',
  nu: '哪件兵器附件有弯曲的兽颈和错银纹？',
  ma: '模拟拉车的动物，身体两侧还有挽具痕迹的是谁？',
  xiong: '沉甸甸的小熊，哪件器物能让席角不翘起来？',
  lu: '香烟从山峰间的孔洞飘出，哪一件能做到？',
  lian: '圆筒有盖，可以把梳妆用品收进去的是谁？',
  yang: '哪件酒器有弯角和四蹄，背上还能装酒？',
  pushou: '哪件兽面构件装在门上，可以衔住门环？',
  bixie: '哪只青铜瑞兽背生双翼，名字有驱邪之意？',
  chan: '背上有疙瘩、后腿弯曲的鎏金小动物是哪件？',
  jing: '背面有葡萄和走兽，正面磨亮能照人的是谁？',
  niu: '四肢收在肚下、头顶两角的唐代小铜雕是谁？',
  xue: '哪件辽代金属随葬品模仿了脚上的穿戴？',
  yin: '狮子蹲在方座上，底下能留下印文的是谁？',
  xiang: '哪件有长鼻和六根牙，背上还承托过宝座？',
  long: '哪面镜背上有两条龙和“至元四年”四个字？',
  ji: '两头翘起、下有短足，馆方暂定明代的礼器是谁？',
  ti: '有龙形提梁、带盖又有壶嘴，哪件能提起来倒水？',
  kou: '上细下宽、下端有圆形透空的近现代服饰配件是哪件？',
  ding: '想架起火来煮一锅肉，选哪件器物？',
  gui: '熟饭装进圆肚子，下面还有圈足。我是谁？',
  yi: '握着鋬，从长长的流倒水洗手。该用谁？',
  pan: '匜浇下来洗手的水，用哪件浅口器接？',
  li: '三只鼓鼓的袋足能受热，适合熬粥。我是谁？',
  yan: '下层烧水，上层蒸食物。该选哪件？',
  fu: '长方形，盖子翻过来也能盛饭。我是谁？',
  jian: '盛一盆水照出自己的倒影，选哪件器物？',
  jue: '有长流、尖尾和三只细足的酒器是哪件？',
  zun: '能装酒，长得像猫头鹰。说的是谁？',
  zhong: '把大小不同的钟挂上架，敲击奏乐。选哪件？',
  you: '有盖又有高高的提梁，器身方方的酒器是哪件？',
  sword: '两面开刃，顶端有尖锋。哪件兵器能直刺？',
  gu: '口像喇叭，中段细长，圈足向外撇的酒器是谁？',
  he: '有长管形的流、盖和三足，能盛水注水的是谁？',
  dou: '高柄托着圆盘，名字和一种粮食相同，哪件能盛菜？',
  hu: '小口、鼓腹，肩上有一对小耳，哪件酒器像个圆罐？',
  ge: '装上长柄，用横刃勾击。它是什么兵器？',
}

function heading(title: string, exit = 'close') {
  return `<header class="panel-head"><h2 id="dialog-title">${title}</h2>${exit ? `<button class="cross" aria-label="${exit === 'back' ? '返回' : '关闭'}" data-action="${exit}">${icon(exit === 'back' ? 'back' : 'close')}</button>` : ''}</header>`
}
const action = (key: string, label: string, color = 'gold') =>
  `<button data-action="${key}" class="btn ${color}">${label}</button>`
const row = (art: string, title: string, desc: string) =>
  `<div class="row">${img(art)}<div><h3>${title}</h3><p>${desc}</p></div></div>`
const soundButton = (k: Kind) =>
  `<button class="listen-effect" data-effect="${k}" aria-label="听${catalog[k].name}的音效">${pronunciation(k)}${icon('sound')}</button>`

export function menu(
  g: Game,
  battle: boolean,
  muted: boolean,
  saving: boolean,
  names: boolean,
  volume: number,
) {
  return (
    heading('器灵争霸 · v0.5.0') +
    `<div class="inside">
    <div class="subtitle">第 ${g.round} / 10 回合 · ${waves[g.round - 1]}</div>
    <nav class="project-links" aria-label="项目链接"><a href="https://github.com/holynova/bronze-autochess" target="_blank" rel="noopener noreferrer">GitHub 源码 ↗</a><a href="/credits.txt" target="_blank" rel="noopener noreferrer">文物图片来源 ↗</a></nav>
    ${row('coin', '招募与合成', '点卡牌招募，长按看技能。三件同名同星的器灵自动合成，最高三星。')}
    ${row('ding', '调整队形', '把鼎、盘放前排，簋、匜放后排。轻点查看，再点收起。拖到空格移动，拖到其他器灵身上交换，也能拖进备战席。')}
    ${row('trophy', '实时排行', '开战后点榜单切换统计。伤害和承伤只算实际扣血，治疗和护盾按实际增加量计算。点头像暂停看技能。')}
    ${row('blades', '击败烈焰方鼎', '开战后自动交锋，超时算负。输掉本回合扣 ' + damageFor(g.round) + ' 生命，下一轮全员复原。守住生命，在第十回合取胜！')}
    ${row('book', '识器得金币', '隔轮有一道识器题，答对加一金币。图鉴按年代看实物。第 5 至 10 回合，开局商店会按年代轮换推荐器灵。技能、羁绊和拟音是游戏设定。')}
    <p class="caption">${saving ? '本机自动保存 · 重开保留图鉴与答题记录' : '本机存储不可用 · 进度仅保留到关闭页面'}</p>
    <label class="volume">音效音量<input id="volume" type="range" min="10" max="100" step="5" value="${Math.round(volume * 100)}"><output for="volume">${Math.round(volume * 100)}%</output></label>
    <div class="inline">${action('mute', muted ? '开启声音' : '静音', 'blue')}${action('names', names ? '隐藏器名' : '显示器名', 'blue')}${action('reset', '重新开局', 'sell')}</div>
    <div class="inline">${battle ? '' : action('practice', '演武试招', 'blue')}${action('close', battle ? '返回战斗' : '回到布阵')}</div></div>`
  )
}

export function confirmation() {
  return (
    heading('重新开局', 'back') +
    `<div class="inside centered">${img('mask', 'hero-icon')}
  <h3>从第 1 回合重新开始？</h3><p>当前的金币、阵容和强化将重置。图鉴、最高星级和答题记录会保留。</p>
  <div class="inline">${action('back', '取消', 'blue')}${action('restart', '重新开局')}</div></div>`
  )
}

export function book(g: Game, practice = false, index = -1) {
  const card = (
    k: Kind,
  ) => `<button class="collect ${!practice && g.seen[k] === 3 ? 'mastered' : g.seen[k] ? '' : 'unseen'}" data-relic="${k}">
    ${portrait(k)}${jobBadge(k)}<span class="badges">${g.seen[k] ? starRow(g.seen[k]) : practice ? '其他队' : '未招募'}</span>
    <span class="label">${pronunciation(k)}</span></button>`
  const chapterList = chapters
    .map((c, i) => {
      if (index !== -1 && index !== i) return ''
      const single = c.pieces.length === 1
      return `<section class="epoch ${single ? 'single' : ''}">
   <div class="time-line"><strong>${String(i + 1).padStart(2, '0')} · ${c.era}</strong><span>${c.span}</span></div>
   <div class="epoch-body">
   ${single ? card(c.pieces[0]) : ''}
   <div class="chronicle"><h3>${c.title}</h3><p>${c.story} <a href="${c.source}" target="_blank" rel="noopener noreferrer">${c.reference} ↗</a></p></div>
   </div>
   ${single ? '' : `<div class="collection">${c.pieces.map(card).join('')}</div>`}
   </section>`
    })
    .join('')
  return (
    heading('器灵图鉴') +
    `<div class="inside timeline">
    <div class="details-line">${practice ? `本队器灵 ${g.pieces.length} / ${kinds.length} <span>试招期间不计收藏</span>` : `已收集 ${Object.keys(g.seen).length} / ${kinds.length} <span>识器答对 ${g.correct} 题</span>`}</div>
    <nav aria-label="青铜器年代" class="era-nav">
    <button data-era="${Math.max(-1, index - 1)}" ${index < 0 ? 'disabled' : ''}>${index === 0 ? '全览' : '上一章'}</button>
    <select id="era" aria-label="选择历史时期"><option value="-1">青铜通史 · 全览</option>
    ${chapters.map((c, i) => `<option value="${i}" ${index === i ? 'selected' : ''}>${i + 1} · ${c.era}</option>`).join('')}</select>
    <button data-era="${index === chapters.length - 1 ? -1 : index + 1}">${index < 0 ? '逐章看' : index === chapters.length - 1 ? '全览' : '下一章'}</button></nav>
    <p class="caption">按代表实物分章 · 器型可能更早出现或沿用多朝</p>
    ${chapterList}
    <p class="caption">点器灵听音效、看实物 · 三星解锁金框收藏</p>
    ${practice || index !== -1 ? '' : g.victories ? prizeButton() : '<div class="locked">击败第十关首领，解锁方鼎收藏卡</div>'}</div>`
  )
}

function related(k: Kind) {
  const others = comparisons.filter((p) => p.includes(k)).map(([a, b]) => (a === k ? b : a))
  return others.length
    ? `<div class="compare">比一比 ${others.map((other) => `<button data-compare="${other}">${img(other)}${chapterOf(other).era} · ${catalog[other].name}</button>`).join('')}</div>`
    : ''
}

function prizeButton() {
  return `<button data-action="prize" class="prize-button">${img('boss')}<span>收藏卡 · 商代方鼎<small>点击查看文物实拍</small></span>${img('trophy')}</button>`
}
export function prize(inBook: boolean) {
  return (
    heading('通关收藏 · 方鼎', inBook ? 'back' : '') +
    `<div class="inside centered">
    ${photograph('fangding', true, true)}
    <button class="listen-effect" data-action="prize-effect">方鼎 <small>fāng dǐng</small> ${icon('sound')}</button>
    <p class="body-text">烈焰方鼎的造型取自青铜方鼎。对比图鉴里的圆鼎，看看它的腹部和足有什么不同。</p>
    ${action('back', inBook ? '回到图鉴' : '回到战报')}</div>`
  )
}

function photograph(k: ObjectKey, solved: boolean, explore = false) {
  const m = museum[k]
  const attribution = `<a href="${m.link}" target="_blank" rel="noopener noreferrer">${m.credit}</a> · <a href="${m.url}" target="_blank" rel="noopener noreferrer">${m.license}</a>`
  const points = explore
    ? parts[k]
        .map(
          ([x, y, name], i) =>
            `<button type="button" class="point" data-part="${i}" data-object="${k}" aria-pressed="false" aria-label="查看${name}" style="left:${x}%;top:${y}%"></button>`,
        )
        .join('')
    : ''
  return `<figure><div class="image-frame"><span><img src="/museum/${k}.webp" alt="${solved ? m.title : '待辨认的青铜器实物'}">${points}</span></div>
    ${explore ? '<div id="object-part" aria-live="polite">点金色标记，看看各部位的用途</div>' : ''}
    <figcaption>${solved ? `<b>${m.title} · ${m.date}</b>` : ''}${attribution} · 缩放转码</figcaption></figure>`
}

export function detail(k: Kind, star: Star, back: boolean, photo: boolean) {
  const a = catalog[k],
    s = stats(k, star)
  return (
    heading((star === 3 && photo ? '三星收藏' : a.family) + ' · ' + a.name, back ? 'back' : 'close') +
    `<div class="inside centered">
    <div class="tabs"><button data-action="game-art" aria-pressed="${!photo}">器灵技能</button>
    <button data-action="photo" aria-pressed="${photo}">文物实拍</button></div>
    ${photo ? photograph(k, true, true) : `<div class="pedestal">${example(k)}<span class="badges">${starRow(star)}</span></div>`}
    ${soundButton(k)}<div class="subtitle">${a.use} · ${photo ? a.family : a.role}</div>
    ${
      photo
        ? `<p class="body-text">${a.fact}</p>${related(k)}`
        : `<div class="relic-date">${museum[k].title} · ${museum[k].date}</div><div class="numbers">${img('heart')}${s.hp} ${img('blades')}${s.attack} ${img('coin')}${a.cost}</div>
    <div class="slate"><h3>${a.skill}</h3><p>${a.info}</p></div>`
    }
    ${action(photo ? 'game-art' : 'photo', photo ? '查看技能' : '看看真器物', 'blue')}</div>`
  )
}

export function rival(k: Foe, star: Star) {
  const s = stats(k, star)
  return (
    heading('敌方器灵') +
    `<div class="inside centered"><div class="pedestal enemy-art">${img(k)}<span class="badges">${starRow(star)}</span></div>
    <h3>${enemy[k][0]}</h3><div class="numbers">${img('heart')}${s.hp} ${img('blades')}${s.attack}</div>
    <p>${enemy[k][1]}</p>${action('close', '回到布阵')}</div>`
  )
}

export function synergies(g: Game) {
  const team = onField(g)
  const { counts, active } = traits(team)
  const families = [
    ['食器', counts.食器, 2, '两种食器充能加快 20%，三种再提升 35% 治疗。'],
    ['水器', counts.水器, 2, '两种水器让全队的护盾量提高 25%。'],
    ['酒器', counts.酒器, 2, '两种酒器充能加快 20%。'],
  ] as const
  return (
    heading('阵容羁绊') +
    `<div class="inside">
    <div class="details-line">上阵 ${team.length} / ${cap(g.round)} <span>激活 ${active.length} 组搭配</span></div>
    ${g.boon ? row(boons[g.boon][2], boons[g.boon][0], boons[g.boon][1]) : ''}
    ${pairs
      .map(
        (pair) => `<div class="pair ${active.includes(pair) ? 'active' : ''}">
        <div class="twins">${[pair.a, pair.b].map((k) => `<button class="${team.some((p) => p.kind === k) ? '' : 'missing'}" data-relic="${k}">${img(k)}${catalog[k].name}</button>`).join('')}</div>
        <div><h3><button class="pair-sound" data-pair="${pair.sound}" aria-label="听${pair.name}的组合音效">${pair.name}${icon('sound')}</button> <small>${active.includes(pair) ? '已激活' : '待上阵'}</small></h3><p>${pair.desc}</p></div></div>`,
      )
      .join('')}
    <h3>同类加成</h3>
    ${families.map(([f, n, min, desc]) => `<p class="family ${n >= min ? 'lit' : ''}"><b>${f} ${n}/${min}</b>${desc}</p>`).join('')}
    <p class="caption">同名只算一种 · 备战席不生效 · 第六回合上阵上限增至 6</p></div>`
  )
}

export function result(g: Game) {
  const win = g.lastWin,
    end = g.phase === 'end'
  const title = win ? (end ? '演武场冠军' : '本回合胜利') : end ? '挑战结束' : '本回合惜败'
  const tip = !win
    ? g.round >= 4
      ? '试试让匜浇水灭火、盘接水护住全队，再补一名输出。'
      : '把鼎摆在最前排，簋在后排盛饭，给全队恢复生命。'
    : ''
  return (
    heading(title, '') +
    `<div class="inside centered outcome">
    <div class="prize">${img(win ? 'trophy' : end ? 'boss' : 'guard')}</div>
    <h3>第 ${g.round} 回合 · ${waves[g.round - 1]}</h3>
    <div class="numbers">${img('heart')}${g.hp}${end ? '' : img('coin') + '+' + reward(!!win)} ${img('blades')}${g.wins} 胜</div>
    ${
      end
        ? `<p>${win ? '成功击败烈焰方鼎！' : g.hp ? '烈焰方鼎守住了最后一关。' : '生命耗尽，本次演武结束。'}</p>
    <div class="slate"><h3>本局阵容</h3><div class="lineup">${onField(g)
      .map((p) => `<div>${img(p.kind)}<span>${starRow(p.star)}</span></div>`)
      .join('')}</div>
    <p>图鉴 ${Object.keys(g.seen).length}/${kinds.length} · 累计通关 ${g.victories} 次</p></div>
    ${win ? prizeButton() : ''}${action('restart', '再来一局')}`
        : `
    <p>${win ? '全员已恢复，准备下一回合！' : '本轮失去 ' + damageFor(g.round) + ' 生命，器灵已全部复原。'}</p>
    ${tip ? `<div class="slate"><p>${tip}</p></div>` : ''}
    ${
      g.highlights?.length
        ? `<div class="slate recaps">${g.highlights
            .map(
              (h) => `<button data-effect="${h.kind}">${img(h.kind)}
      <span><span class="brief">${pronunciation(h.kind)}${icon('sound')}</span>${describe(h)}</span></button>`,
            )
            .join('')}</div>`
        : ''
    }
    ${action('continue', g.round % 2 === 1 ? '识器赢金币' : '第 ' + (g.round + 1) + ' 回合')}`
    }
    </div>`
  )
}

export function quiz(g: Game, muted: boolean) {
  const q = g.question!
  const k = q.target,
    a = catalog[k]
  const correct = q.picked === k
  const demo =
    q.mode === 'use'
      ? pairs.find(
          (pair) =>
            (pair.a === 'yi' || (pair.a === 'ding' && pair.b === 'gui')) && (k === pair.a || k === pair.b),
        )
      : undefined
  const photo = q.mode === 'photo',
    hear = q.mode === 'hear'
  return (
    heading(photo ? '看实物认器' : hear ? '听音认器' : '猜猜我是谁', '') +
    `<div class="inside centered quiz">
    <h3>${photo ? (k === 'fu' ? '前景那件长方形器物叫什么？' : '这件青铜器叫什么？') : hear ? '听声音，猜猜它在做什么？' : clues[k]}</h3>
    ${photo ? photograph(k, !!q.picked) : hear ? `<button class="listen" data-action="listen">${icon('sound')}${muted ? '仅试听一次' : '再听一遍'}</button><details class="listen-hint" ${muted ? 'open' : ''}><summary>看文字线索</summary><p>${clues[k]}</p></details>` : ''}
    <div class="options">${q.options
      .map(
        (
          choice,
        ) => `<button class="option ${q.picked ? (choice === k ? 'right' : choice === q.picked ? 'wrong' : '') : ''}" data-answer="${choice}" ${q.picked ? 'disabled' : ''}>
      ${img(choice)}<b>${catalog[choice].name}</b><small>${hear && !q.picked ? catalog[choice].use : catalog[choice].pinyin}</small></button>`,
      )
      .join('')}</div>
    ${
      q.picked
        ? `<div class="slate"><h3>${correct ? '答对了！金币 +1' : '再认识一下它'}</h3>
      ${demo ? `<div class="quiz-duo">${duet(demo.a, demo.b)}${soundButton(k)}</div>` : soundButton(k)}
      <p>${a.fact}</p></div>
      ${action('continue', g.round === 5 ? '选择强化' : '第 ' + (g.round + 1) + ' 回合')}`
        : `<p>答对得 1 金币，答错不扣分</p><button class="skip" data-action="continue">跳过本题</button>`
    }</div>`
  )
}

export function choice() {
  return (
    heading('选择强化', '') +
    `<div class="inside centered"><p>任选一项，持续到本局结束</p>
  ${Object.entries(boons)
    .map(
      ([k, [title, desc, key]]) =>
        `<button class="boon" data-boon="${k}">${row(key, title, desc)}</button>`,
    )
    .join('')}
  <div class="subtitle">下回合可以上阵 6 件器灵</div></div>`
  )
}
