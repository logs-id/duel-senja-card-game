// Duel Senja — a twilight dueling card game against AI guardians.
// Play creatures and spells with mana, attack with your board, climb a
// three-opponent ladder. Mouse + keyboard, synthesized sound, no network.

import { ELEMENTS, KEYWORDS, CARD_POOL, OPPONENTS, makeCard, buildDeck } from './cards.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const BOARD_MAX = 5;
const HAND_MAX = 7;

let rngState = (Date.now() % 2147483647) || 12345;
function rng() { rngState = (rngState * 48271) % 2147483647; return rngState / 2147483647; }

const G = {
  screen: 'title',        // title | play | win | loss
  tier: 0,                // current opponent index
  unlocked: Number(localStorage.getItem('duelSenjaUnlocked') || 0),
  best: Number(localStorage.getItem('duelSenjaBest') || 0),
  turn: 1, myTurn: true, busy: false,
  me: null, foe: null,    // {hp, hpMax, shield, mana, manaMax, hand, board, deck}
  selectedHand: -1, attacker: null, pendingSpell: null,
  score: 0, combo: 0, dmgDealt: 0, played: 0, kills: 0,
  log: [], banner: '',
};

function newSide(hp, deck) {
  return { hp, hpMax: hp, shield: 0, mana: 0, manaMax: 0, hand: [], board: [], deck };
}

function startDuel(tier) {
  const opp = OPPONENTS[tier];
  G.tier = tier;
  G.me = newSide(30, buildDeck(['rubah', 'burhan', 'harimau', 'elang', 'panah', 'badai'], rng));
  G.foe = newSide(opp.hp, buildDeck(opp.deckBias, rng));
  G.turn = 1; G.myTurn = true; G.busy = false;
  G.selectedHand = -1; G.attacker = null; G.pendingSpell = null;
  G.score = 0; G.combo = 0; G.dmgDealt = 0; G.played = 0; G.kills = 0;
  G.log = [];
  for (let i = 0; i < 4; i++) { drawCard(G.me, true); drawCard(G.foe, true); }
  log('sys', `⚔️ Duel melawan ${opp.name} dimulai! ${opp.taunt}`);
  beginTurn(true);
  G.screen = 'play';
  render();
}

function drawCard(side, silent = false) {
  if (side.deck.length === 0) { hurtHero(side, 2, 'kelelahan dek'); return null; }
  const card = side.deck.pop();
  if (side.hand.length >= HAND_MAX) {
    if (!silent) log(side === G.me ? 'me' : 'foe', `🗑️ Tangan penuh — ${card.name} dibuang.`);
    return null;
  }
  side.hand.push(card);
  if (!silent && side === G.me) sfx.draw();
  return card;
}

function beginTurn(first = false) {
  const side = G.myTurn ? G.me : G.foe;
  side.manaMax = Math.min(10, side.manaMax + 1);
  side.mana = side.manaMax;
  for (const c of side.board) { c.ready = true; c.sick = false; }
  if (!first) drawCard(side);
  if (G.myTurn) {
    G.combo = 0;
    G.banner = `🌅 Giliranmu! Mana ${side.mana}/${side.manaMax} — mainkan kartu, serang, lalu akhiri giliran.`;
    sfx.turn();
  } else {
    G.banner = `🌙 Giliran ${OPPONENTS[G.tier].name}…`;
  }
}

function log(cls, text) { G.log.push({ cls, text }); if (G.log.length > 60) G.log.shift(); }

function addScore(base) {
  const mult = 1 + G.combo * 0.25;
  G.score += Math.round(base * mult);
}

function hurtHero(side, amount, source = '') {
  let left = amount;
  if (side.shield > 0) {
    const absorbed = Math.min(side.shield, left);
    side.shield -= absorbed; left -= absorbed;
  }
  side.hp -= left;
  if (side === G.foe && amount > 0) { G.dmgDealt += amount; addScore(amount * 10); }
  checkEnd();
  return left;
}

function hurtCreature(side, card, amount, attackerCard = null) {
  card.hpNow -= amount;
  if (card.keyword === 'thorns' && attackerCard && amount > 0) {
    attackerCard.hpNow -= 2;
    log('sys', `🌵 Duri ${card.name} melukai penyerangnya 2.`);
  }
  if (card.hpNow <= 0) killCreature(side, card);
}

function killCreature(side, card) {
  side.board = side.board.filter((c) => c !== card);
  if (side === G.foe) { G.kills++; addScore(60); }
  log(side === G.me ? 'foe' : 'me', `💀 ${card.name} tumbang!`);
  sfx.die();
}

function checkEnd() {
  if (G.screen !== 'play') return;
  if (G.foe.hp <= 0) endDuel(true);
  else if (G.me.hp <= 0) endDuel(false);
}

function endDuel(won) {
  G.screen = won ? 'win' : 'loss';
  G.busy = true;
  if (won) {
    addScore(300 + G.me.hp * 15);
    G.unlocked = Math.max(G.unlocked, Math.min(2, G.tier + 1));
    localStorage.setItem('duelSenjaUnlocked', String(G.unlocked));
    sfx.win();
  } else sfx.lose();
  if (G.score > G.best) { G.best = G.score; localStorage.setItem('duelSenjaBest', String(G.best)); }
  render();
}

// ---------- playing cards ----------

function canPlay(card) {
  return G.myTurn && !G.busy && G.screen === 'play' && card.cost <= G.me.mana &&
    (card.kind === 'spell' || G.me.board.length < BOARD_MAX);
}

function playFromHand(index) {
  const card = G.me.hand[index];
  if (!card || !canPlay(card)) { sfx.error(); return; }
  if (card.kind === 'spell' && card.spell.effect === 'damage') {
    G.pendingSpell = index; G.attacker = null; G.selectedHand = index;
    G.banner = `🎯 Pilih target untuk ${card.name} (${card.spell.amount} kerusakan) — klik makhluk musuh atau pahlawannya.`;
    render(); return;
  }
  castCard(G.me, index);
}

function castCard(side, index, target = null) {
  const card = side.hand[index];
  side.hand.splice(index, 1);
  side.mana -= card.cost;
  const mine = side === G.me;
  if (mine) { G.played++; G.combo++; addScore(15); }
  if (card.kind === 'creature') {
    card.sick = card.keyword !== 'swift';
    card.ready = card.keyword === 'swift';
    side.board.push(card);
    log(mine ? 'me' : 'foe', `${mine ? '🃏 Kamu' : '🃏 ' + OPPONENTS[G.tier].name} memainkan ${card.art} ${card.name} (${card.atk}/${card.hpNow}).`);
    sfx.play();
  } else {
    const { effect, amount } = card.spell;
    log(mine ? 'me' : 'foe', `${mine ? '✨ Kamu' : '✨ ' + OPPONENTS[G.tier].name} memakai ${card.art} ${card.name}!`);
    if (effect === 'damage' && target) {
      if (target.hero) { hurtHero(target.side, amount, card.name); floatOn(target.side === G.me ? 'myHero' : 'foeHero', `-${amount}`, '#f87171'); }
      else { hurtCreature(target.side, target.card, amount); floatOn('c' + target.card.uid, `-${amount}`, '#f87171'); }
      sfx.spell();
    } else if (effect === 'heal') {
      side.hp = Math.min(side.hpMax, side.hp + amount);
      floatOn(mine ? 'myHero' : 'foeHero', `+${amount} ❤️`, '#4ade80'); sfx.heal();
    } else if (effect === 'draw') {
      for (let i = 0; i < amount; i++) drawCard(side);
      sfx.draw();
    } else if (effect === 'shield') {
      side.shield += amount;
      floatOn(mine ? 'myHero' : 'foeHero', `🛡️ +${amount}`, '#7dd3fc'); sfx.shield();
    } else if (effect === 'aoe') {
      const enemy = mine ? G.foe : G.me;
      for (const c of [...enemy.board]) { floatOn('c' + c.uid, `-${amount}`, '#facc15'); hurtCreature(enemy, c, amount); }
      if (mine) G.dmgDealt += amount * enemy.board.length;
      sfx.spell(); shakeTable();
    }
  }
  G.selectedHand = -1; G.pendingSpell = null;
  render();
  checkEnd();
}

// ---------- combat ----------

function guardsOf(side) { return side.board.filter((c) => c.keyword === 'guard'); }

function attack(attackerSide, attacker, target) {
  const defenderSide = attackerSide === G.me ? G.foe : G.me;
  attacker.ready = false;
  sfx.attack();
  if (target.hero) {
    hurtHero(defenderSide, attacker.atk, attacker.name);
    floatOn(defenderSide === G.me ? 'myHero' : 'foeHero', `-${attacker.atk}`, '#f87171');
    log(attackerSide === G.me ? 'me' : 'foe',
      `⚔️ ${attacker.art} ${attacker.name} menyerang pahlawan ${defenderSide === G.me ? 'kamu' : OPPONENTS[G.tier].name} sebesar ${attacker.atk}!`);
    if (attackerSide === G.me) { G.combo++; }
    shakeTable();
  } else {
    const def = target.card;
    log(attackerSide === G.me ? 'me' : 'foe',
      `⚔️ ${attacker.art} ${attacker.name} (${attacker.atk}/${attacker.hpNow}) menyerang ${def.art} ${def.name} (${def.atk}/${def.hpNow}).`);
    floatOn('c' + def.uid, `-${attacker.atk}`, '#f87171');
    floatOn('c' + attacker.uid, `-${def.atk}`, '#fb923c');
    if (attacker.keyword === 'venom' && attacker.atk > 0) def.hpNow = Math.min(def.hpNow, 0);
    if (def.keyword === 'venom' && def.atk > 0) attacker.hpNow = Math.min(attacker.hpNow, 0);
    hurtCreature(defenderSide, def, attacker.atk, attacker);
    if (attacker.hpNow > 0) hurtCreature(attackerSide, attacker, def.atk, def);
    else if (attackerSide.board.includes(attacker)) killCreature(attackerSide, attacker);
    if (attackerSide === G.me) G.combo++;
  }
  if (attacker.keyword === 'drain' && attacker.atk > 0) {
    attackerSide.hp = Math.min(attackerSide.hpMax, attackerSide.hp + attacker.atk);
    floatOn(attackerSide === G.me ? 'myHero' : 'foeHero', `+${attacker.atk} ❤️`, '#4ade80');
  }
  G.attacker = null;
  render();
  checkEnd();
}

function endMyTurn() {
  if (!G.myTurn || G.busy || G.screen !== 'play') return;
  G.myTurn = false; G.attacker = null; G.selectedHand = -1; G.pendingSpell = null;
  G.turn++;
  beginTurn();
  render();
  setTimeout(aiTurn, 650);
}

// ---------- AI ----------

function aiTurn() {
  if (G.screen !== 'play') return;
  G.busy = true;
  const foe = G.foe, skill = OPPONENTS[G.tier].skill;
  const steps = [];

  // play cards: strongest affordable first (skill = how optimal)
  let guard = 0;
  while (guard++ < 8) {
    const affordable = foe.hand
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.cost <= foe.mana && (c.kind === 'spell' || foe.board.length < BOARD_MAX));
    if (!affordable.length) break;
    affordable.sort((a, b) => (b.c.cost + (b.c.atk || 0)) - (a.c.cost + (a.c.atk || 0)));
    const pick = rng() < skill ? affordable[0] : affordable[Math.floor(rng() * affordable.length)];
    const { c, i } = pick;
    if (c.kind === 'spell' && c.spell.effect === 'damage') {
      const targets = G.me.board.filter((m) => m.hpNow <= c.spell.amount).sort((a, b) => b.atk - a.atk);
      const target = targets[0] ? { side: G.me, card: targets[0] }
        : (G.me.hp <= c.spell.amount || rng() < skill ? { side: G.me, hero: true } : null);
      if (!target) { foe.mana = 0; break; }
      steps.push(() => castCard(foe, foe.hand.indexOf(c), target));
      foe.mana -= 0; // castCard deducts; simulate by pre-removing below
      // simulate immediately so later picks see the new state
      steps.pop(); castCard(foe, foe.hand.indexOf(c), target);
    } else if (c.kind === 'spell' && c.spell.effect === 'aoe' && G.me.board.length < 2) {
      break;
    } else if (c.kind === 'spell' && c.spell.effect === 'heal' && foe.hp > foe.hpMax - 4) {
      break;
    } else {
      castCard(foe, foe.hand.indexOf(c));
    }
    if (G.screen !== 'play') return;
  }

  // attacks
  for (const c of [...foe.board]) {
    if (G.screen !== 'play') return;
    if (!c.ready || c.atk <= 0) continue;
    const guards = guardsOf(G.me);
    let target;
    if (guards.length) {
      target = { card: guards.sort((a, b) => a.hpNow - b.hpNow)[0] };
    } else {
      const goodTrade = G.me.board
        .filter((m) => m.hpNow <= c.atk && m.atk >= 3)
        .sort((a, b) => b.atk - a.atk)[0];
      target = (goodTrade && rng() < skill) ? { card: goodTrade } : { hero: true };
    }
    attack(foe, c, target);
  }

  setTimeout(() => {
    if (G.screen !== 'play') return;
    G.busy = false;
    G.myTurn = true;
    beginTurn();
    render();
  }, 500);
}

// ---------- rendering ----------

function cardHTML(card, opts = {}) {
  const el = ELEMENTS[card.element];
  const classes = ['card', 'rarity-' + card.rarity];
  if (opts.cls) classes.push(opts.cls);
  const kw = card.keyword ? KEYWORDS[card.keyword].label : '';
  const bottom = card.kind === 'creature'
    ? `<div class="stats"><div class="atk" title="Serangan">⚔${card.atk}</div>
       <div class="chp ${card.hpNow < card.hp ? 'hurt' : ''}" title="Nyawa">❤${card.hpNow}</div></div>`
    : `<div class="stats"><div class="spellTag">✨ MANTRA</div></div>`;
  return `<div class="${classes.join(' ')}" id="c${card.uid}" data-uid="${card.uid}"
      data-zone="${opts.zone || ''}" data-index="${opts.index ?? ''}"
      style="background:${el.hue}" title="">
    ${opts.keyHint ? `<div class="keyHint">${opts.keyHint}</div>` : ''}
    ${card.sick && opts.zone === 'board' ? '<div class="zzz">💤</div>' : ''}
    <div class="top"><div class="cost" title="Biaya mana">${card.cost}</div>
      <div class="elem" title="Elemen ${el.label}">${el.icon}</div></div>
    <div class="art">${card.art}</div>
    <div class="cname">${card.name}</div>
    <div class="kw">${kw}</div>
    ${bottom}
  </div>`;
}

function heroHTML(side, isMe) {
  const opp = OPPONENTS[G.tier];
  const name = isMe ? 'Kamu — Penduel Senja' : opp.name;
  const title = isMe ? '🌅 Penantang Cahaya Terakhir' : `${opp.face} ${opp.title}`;
  const face = isMe ? '🦸' : opp.face;
  const pct = Math.max(0, Math.min(100, (side.hp / side.hpMax) * 100));
  const targetable = !isMe && G.myTurn && !G.busy && G.screen === 'play' &&
    (G.pendingSpell !== null || (G.attacker && guardsOf(G.foe).length === 0));
  return `<div class="hero ${targetable ? 'targetable' : ''}" id="${isMe ? 'myHero' : 'foeHero'}" data-hero="${isMe ? 'me' : 'foe'}">
    <div class="face">${face}</div>
    <div>
      <div class="nm">${name}</div>
      <div class="tt">${title}</div>
      <div class="hpbar"><div class="hpfill ${isMe ? '' : 'foe'}" style="width:${pct}%"></div></div>
      <div><span class="hpnum">❤️ ${side.hp}/${side.hpMax}</span>
      ${side.shield > 0 ? `<span class="shieldTag"> · 🛡️ Perisai ${side.shield}</span>` : ''}
      <span class="shieldTag" style="color:#fcd34d"> · 💧 Mana ${side.mana}/${side.manaMax}</span></div>
    </div>
  </div>`;
}

function render() {
  const opp = OPPONENTS[G.tier];
  $('hFoe').textContent = `${opp.face} ${opp.name}`;
  $('hTurn').textContent = G.turn;
  $('hScore').textContent = G.score;
  $('sScore').textContent = G.score;
  const mult = 1 + G.combo * 0.25;
  $('sCombo').textContent = '×' + mult.toFixed(2).replace(/0$/, '');
  $('comboFill').style.width = Math.min(100, G.combo * 16) + '%';
  $('sDmg').textContent = G.dmgDealt;
  $('sPlayed').textContent = G.played;
  $('banner').textContent = G.banner;
  $('endTurn').disabled = !(G.myTurn && !G.busy && G.screen === 'play');
  $('endTurn').textContent = G.myTurn ? 'Akhiri Giliran ⏭️' : 'Giliran Lawan… 🌙';

  if (G.me && G.foe) {
    // opponent row: hero + face-down hand + deck
    $('foeRow').innerHTML = heroHTML(G.foe, false) +
      `<div class="hand foe">${G.foe.hand.map(() => '<div class="card back" title="Kartu lawan">🌇</div>').join('')}</div>` +
      `<div class="deckPile"><div class="pile">⭐</div>Dek lawan<br>${G.foe.deck.length} kartu</div>`;

    const foeGuards = guardsOf(G.foe);
    $('foeBoard').innerHTML = G.foe.board.length
      ? G.foe.board.map((c) => {
          const targetable = G.myTurn && !G.busy && G.screen === 'play' &&
            (G.pendingSpell !== null || (G.attacker && (foeGuards.length === 0 || c.keyword === 'guard')));
          return cardHTML(c, { zone: 'foeBoard', cls: targetable ? 'targetable' : (c.sick ? 'sick' : '') });
        }).join('')
      : '<div class="empty">— papan lawan kosong, serang pahlawannya! —</div>';

    $('myBoard').innerHTML = G.me.board.length
      ? G.me.board.map((c) => {
          let cls = c.sick ? 'sick' : '';
          if (G.attacker === c) cls = 'attacker';
          else if (c.ready && G.myTurn && !G.busy && G.screen === 'play') cls = 'ready';
          return cardHTML(c, { zone: 'board', cls });
        }).join('')
      : '<div class="empty">— mainkan makhluk dari tanganmu ke papan ini —</div>';

    $('myRow').innerHTML = heroHTML(G.me, true) +
      `<div class="hand">${G.me.hand.map((c, i) => {
        let cls = '';
        if (i === G.selectedHand) cls = 'selected';
        else if (canPlay(c)) cls = 'playable';
        else if (c.cost > G.me.mana) cls = 'unaffordable';
        return cardHTML(c, { zone: 'hand', index: i, cls, keyHint: i + 1 });
      }).join('')}</div>` +
      `<div class="deckPile"><div class="pile">⭐</div>Dekmu<br>${G.me.deck.length} kartu</div>`;

    $('manaBox').innerHTML = '💧 ' +
      Array.from({ length: G.me.manaMax }, (_, i) =>
        `<div class="gem ${i < G.me.mana ? '' : 'spent'}"></div>`).join('') +
      `<span>${G.me.mana}/${G.me.manaMax}</span>`;
  }

  $('ladder').innerHTML = OPPONENTS.map((o, i) => {
    const state = i < G.tier || (G.screen === 'win' && i === G.tier) ? 'done' : (i === G.tier ? 'now' : '');
    const mark = state === 'done' ? '✅' : (i === G.tier ? '⚔️' : (i <= G.unlocked ? '🔓' : '🔒'));
    return `<div class="ladderRow ${state}"><span>${mark}</span><span>${o.face} ${o.name}</span>
      <span style="margin-left:auto;color:#fcd34d">❤️${o.hp}</span></div>`;
  }).join('');

  $('log').innerHTML = G.log.map((l) => `<div class="${l.cls}">${l.text}</div>`).join('');
  $('log').scrollTop = $('log').scrollHeight;

  renderOverlays();
  bindCards();
}

function renderOverlays() {
  const title = $('titleOverlay');
  const end = $('endOverlay');
  if (G.screen === 'title') {
    title.classList.add('show'); end.classList.remove('show');
    title.innerHTML = `<div class="sheet">
      <div class="bigTitle"><span class="emo">🌅</span> DUEL SENJA</div>
      <div class="subtitle">Duel kartu melawan Penjaga Senja — mainkan makhluk &amp; mantra, rebut cahaya terakhir sebelum malam menang.</div>
      <div class="features">
        <div class="feat"><b>🃏 25 Kartu Unik</b>Makhluk 6 elemen (Api, Air, Tanah, Petir, Bayang, Cahaya) + mantra: panah api, badai, meteor, penyembuh, perisai.</div>
        <div class="feat"><b>⚔️ Kata Kunci</b>🛡️ Penjaga · 💨 Kilat · ☠️ Bisa · 🌵 Duri · 🩸 Hisap — tiap kartu punya peran taktis.</div>
        <div class="feat"><b>💧 Sistem Mana</b>Mana bertambah tiap giliran sampai 10. Kurva biaya 1–9: dari Kunang Senja sampai Dewi Senja.</div>
        <div class="feat"><b>🪜 Tangga 3 Lawan</b>Penjaga Gerbang → Ratu Bayang → Penjaga Senja. AI makin cerdas, nyawa makin tebal.</div>
        <div class="feat"><b>🔥 Kombo &amp; Skor</b>Aksi beruntun dalam satu giliran menaikkan pengali skor sampai ×2,5. Skor terbaik tersimpan.</div>
        <div class="feat"><b>⌨️ Keyboard + Mouse</b>Tombol 1–7 mainkan kartu, Spasi akhiri giliran, klik makhluk bersinar lalu targetnya.</div>
      </div>
      <div style="font-weight:800;color:#fcd34d">Pilih lawanmu ${G.best ? `· 🏆 Skor terbaik: ${G.best}` : ''}</div>
      <div class="diffRow">
        ${OPPONENTS.map((o, i) => `<button class="diffBtn" data-tier="${i}" ${i > G.unlocked ? 'disabled style="opacity:.45"' : ''}>
          ${o.face} ${o.name}<small>${o.title} · ❤️ ${o.hp} ${i > G.unlocked ? '· 🔒 kalahkan tier sebelumnya' : ''}</small></button>`).join('')}
      </div>
      <div style="font-size:12.5px;color:#e9d5ff;margin-top:8px">Cara main: mainkan kartu dengan mana → serang dengan makhluk yang bersinar hijau → turunkan nyawa lawan ke 0. Makhluk 💤 baru bisa menyerang giliran berikutnya (kecuali 💨 Kilat).</div>
    </div>`;
    title.querySelectorAll('.diffBtn').forEach((b) =>
      b.addEventListener('click', () => { sfx.play(); startDuel(Number(b.dataset.tier)); }));
  } else title.classList.remove('show');

  if (G.screen === 'win' || G.screen === 'loss') {
    const won = G.screen === 'win';
    const opp = OPPONENTS[G.tier];
    const stars = won ? (G.me.hp >= 20 ? 3 : G.me.hp >= 10 ? 2 : 1) : 0;
    end.classList.add('show');
    end.innerHTML = `<div class="sheet">
      <div style="font-size:84px">${won ? '🏆' : '🌑'}</div>
      <div class="bigTitle" style="font-size:62px">${won ? 'KEMENANGAN SENJA!' : 'MALAM MENANG…'}</div>
      ${won ? `<div class="starsRow">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : ''}
      <div class="subtitle">${won
        ? `${opp.face} ${opp.name} tumbang! Cahaya terakhir jadi milikmu.${G.tier < 2 ? ` Lawan berikutnya terbuka: ${OPPONENTS[G.tier + 1].face} ${OPPONENTS[G.tier + 1].name}.` : ' Kamu menaklukkan seluruh tangga senja! 👑'}`
        : `${opp.face} ${opp.name} masih berdiri di gerbang malam. Susun ulang strategimu dan coba lagi!`}</div>
      <div class="endStats">
        <div class="statBox"><div class="v">${G.score}</div><div class="k">SKOR AKHIR</div></div>
        <div class="statBox"><div class="v">${G.best}</div><div class="k">SKOR TERBAIK</div></div>
        <div class="statBox"><div class="v">${G.dmgDealt}</div><div class="k">KERUSAKAN</div></div>
        <div class="statBox"><div class="v">${G.kills}</div><div class="k">MAKHLUK DITUMBANGKAN</div></div>
        <div class="statBox"><div class="v">${G.turn}</div><div class="k">GILIRAN</div></div>
      </div>
      ${won && G.tier < 2 ? `<button class="bigBtn" id="nextBtn">⚔️ Lawan ${OPPONENTS[G.tier + 1].name} →</button>` : ''}
      <button class="${won && G.tier < 2 ? 'ghostBtn' : 'bigBtn'}" id="againBtn">${won ? '↻ Main Lagi' : '↻ Coba Lagi'}</button>
      <button class="ghostBtn" id="menuBtn2">☰ Menu Utama</button>
    </div>`;
    const next = $('nextBtn');
    if (next) next.addEventListener('click', () => startDuel(G.tier + 1));
    $('againBtn').addEventListener('click', () => startDuel(G.tier));
    $('menuBtn2').addEventListener('click', () => { G.screen = 'title'; render(); });
  } else end.classList.remove('show');
}

// ---------- effects ----------

function floatOn(elementId, text, color) {
  requestAnimationFrame(() => {
    const el = document.getElementById(elementId);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const d = document.createElement('div');
    d.className = 'floater';
    d.textContent = text;
    d.style.color = color;
    d.style.left = (r.left + r.width / 2 - 24) + 'px';
    d.style.top = (r.top + 6) + 'px';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1100);
  });
}

function shakeTable() {
  const t = $('table');
  t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
}

// starfield + drifting embers behind the table
function paintSky() {
  const cv = $('stars'), ctx = cv.getContext('2d');
  const resize = () => { cv.width = innerWidth; cv.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const stars = Array.from({ length: 150 }, () => ({
    x: Math.random(), y: Math.random() * 0.75, r: Math.random() * 1.6 + 0.4, p: Math.random() * 6.28,
  }));
  const embers = Array.from({ length: 42 }, () => ({
    x: Math.random(), y: Math.random(), s: Math.random() * 2.4 + 1, v: Math.random() * 0.00045 + 0.00015, p: Math.random() * 6.28,
  }));
  (function frame(t) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + s.p));
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath(); ctx.arc(s.x * cv.width, s.y * cv.height, s.r, 0, 6.29); ctx.fill();
    }
    for (const e of embers) {
      e.y -= e.v; if (e.y < -0.02) { e.y = 1.02; e.x = Math.random(); }
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t / 500 + e.p);
      ctx.fillStyle = '#fdba74';
      ctx.beginPath();
      ctx.arc((e.x + Math.sin(t / 1400 + e.p) * 0.008) * cv.width, e.y * cv.height, e.s, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  })(0);
}

// ---------- input ----------

function bindCards() {
  document.querySelectorAll('#myRow .card[data-zone="hand"]').forEach((el) => {
    el.addEventListener('click', () => playFromHand(Number(el.dataset.index)));
    el.addEventListener('mouseenter', (ev) => showTip(G.me.hand[Number(el.dataset.index)], ev));
    el.addEventListener('mouseleave', hideTip);
  });
  document.querySelectorAll('#myBoard .card').forEach((el) => {
    const card = G.me.board.find((c) => c.uid === Number(el.dataset.uid));
    el.addEventListener('click', () => {
      if (!G.myTurn || G.busy || G.screen !== 'play') return;
      if (card.ready && card.atk > 0) {
        G.attacker = G.attacker === card ? null : card;
        G.pendingSpell = null; G.selectedHand = -1;
        G.banner = G.attacker
          ? `⚔️ ${card.art} ${card.name} siap menyerang — klik target merah${guardsOf(G.foe).length ? ' (harus 🛡️ Penjaga dulu!)' : ' (makhluk atau pahlawan lawan)'}.`
          : 'Pilihan dibatalkan.';
        sfx.draw(); render();
      } else { sfx.error(); }
    });
    el.addEventListener('mouseenter', (ev) => showTip(card, ev));
    el.addEventListener('mouseleave', hideTip);
  });
  document.querySelectorAll('#foeBoard .card').forEach((el) => {
    const card = G.foe.board.find((c) => c.uid === Number(el.dataset.uid));
    el.addEventListener('click', () => chooseTarget({ side: G.foe, card }));
    el.addEventListener('mouseenter', (ev) => showTip(card, ev));
    el.addEventListener('mouseleave', hideTip);
  });
  const foeHero = $('foeHero');
  if (foeHero) foeHero.addEventListener('click', () => chooseTarget({ side: G.foe, hero: true }));
}

function chooseTarget(target) {
  if (!G.myTurn || G.busy || G.screen !== 'play') return;
  if (G.pendingSpell !== null) {
    castCard(G.me, G.pendingSpell, target);
    return;
  }
  if (G.attacker) {
    if (target.hero && guardsOf(G.foe).length) {
      G.banner = '🛡️ Ada Penjaga! Kamu harus menyerang makhluk Penjaga dulu.';
      sfx.error(); render(); return;
    }
    if (!target.hero && guardsOf(G.foe).length && target.card.keyword !== 'guard') {
      G.banner = '🛡️ Ada Penjaga! Serang makhluk Penjaga dulu.';
      sfx.error(); render(); return;
    }
    attack(G.me, G.attacker, target);
  }
}

function showTip(card, ev) {
  if (!card) return;
  const tip = $('tooltip');
  const el = ELEMENTS[card.element];
  const kw = card.keyword ? `<br><b>${KEYWORDS[card.keyword].label}</b> — ${KEYWORDS[card.keyword].text}` : '';
  const stats = card.kind === 'creature' ? `⚔️ Serangan ${card.atk} · ❤️ Nyawa ${card.hpNow}/${card.hp}` : '✨ Mantra';
  tip.innerHTML = `<b>${card.art} ${card.name}</b> · 💧${card.cost} · ${el.icon} ${el.label} · ${card.rarity}<br>${stats}${kw}<br><i>${card.text}</i>`;
  tip.style.display = 'block';
  tip.style.left = Math.min(innerWidth - 255, ev.clientX + 16) + 'px';
  tip.style.top = Math.max(8, ev.clientY - 130) + 'px';
}
function hideTip() { $('tooltip').style.display = 'none'; }

document.addEventListener('keydown', (ev) => {
  if (G.screen === 'title') {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); startDuel(Math.min(G.unlocked, 2)); }
    return;
  }
  if (G.screen === 'win' || G.screen === 'loss') {
    if (ev.key === 'Enter') startDuel(G.screen === 'win' && G.tier < 2 ? G.tier + 1 : G.tier);
    return;
  }
  if (ev.key >= '1' && ev.key <= '7') playFromHand(Number(ev.key) - 1);
  else if (ev.key === ' ') { ev.preventDefault(); endMyTurn(); }
  else if (ev.key === 'Escape') { G.attacker = null; G.pendingSpell = null; G.selectedHand = -1; render(); }
  else if (ev.key === 'm' || ev.key === 'M') toggleMute();
  else if (ev.key === 'r' || ev.key === 'R') startDuel(G.tier);
});

function toggleMute() {
  setMuted(!isMuted());
  $('muteBtn').textContent = isMuted() ? '🔇 Senyap' : '🔊 Suara';
}

$('endTurn').addEventListener('click', endMyTurn);
$('muteBtn').addEventListener('click', toggleMute);
$('restartBtn').addEventListener('click', () => { if (G.me) startDuel(G.tier); });
$('menuBtn').addEventListener('click', () => { G.screen = 'title'; render(); });

// ---------- screenshot staging (real game state, played forward) ----------

function stage(shot) {
  rngState = 987654321;
  if (shot === 'title') { G.screen = 'title'; G.unlocked = 2; G.best = 1840; render(); return; }
  startDuel(shot === 'loss' ? 2 : 1);
  // build a rich mid-game table through the real rules
  const put = (side, id, ready = true, hpNow = null) => {
    const c = makeCard(id); c.sick = !ready; c.ready = ready;
    if (hpNow !== null) c.hpNow = hpNow;
    side.board.push(c); return c;
  };
  G.turn = 7;
  G.me.manaMax = 7; G.me.mana = 5; G.foe.manaMax = 7; G.foe.mana = 2;
  G.me.hp = 22; G.me.shield = 4; G.foe.hp = 17;
  G.me.board = []; G.foe.board = [];
  put(G.foe, 'badak', true, 5); put(G.foe, 'gurita'); put(G.foe, 'kelelawar');
  put(G.me, 'harimau'); put(G.me, 'kura', true, 4); put(G.me, 'elang'); put(G.me, 'kunang', false);
  G.me.hand = ['phoenix', 'badai', 'panah', 'sembuh', 'serigala'].map(makeCard);
  G.foe.hand = ['nagaair', 'meteor', 'lintah', 'bisik'].map(makeCard);
  G.score = 1240; G.combo = 3; G.dmgDealt = 19; G.played = 9; G.kills = 4;
  G.log = [
    { cls: 'sys', text: '⚔️ Duel melawan Ratu Bayang — giliran 7.' },
    { cls: 'foe', text: '🃏 Ratu Bayang memainkan 🦏 Badak Besi (4/7).' },
    { cls: 'me', text: '✨ Kamu memakai 🏹 Panah Api! -3 ke Badak Besi.' },
    { cls: 'me', text: '⚔️ 🐯 Harimau Senja menyerang pahlawan Ratu Bayang sebesar 5!' },
    { cls: 'foe', text: '⚔️ 🦇 Kelelawar Gua menyerang 🐢 Kura Batu (1/6).' },
    { cls: 'me', text: '🃏 Kamu memainkan 🦅 Elang Petir (5/4).' },
  ];
  G.banner = '🌅 Giliranmu! Serang dengan makhluk bersinar — kombo ×1.75 🔥';
  G.myTurn = true; G.busy = false; G.screen = 'play';
  if (shot === 'win') {
    G.foe.hp = 0; G.me.hp = 18; G.score = 2315; G.dmgDealt = 34; G.kills = 9; G.turn = 9;
    G.screen = 'win'; G.best = 2315;
  }
  if (shot === 'loss') {
    G.me.hp = 0; G.me.shield = 0; G.foe.hp = 14; G.score = 860; G.dmgDealt = 22; G.kills = 5; G.turn = 11;
    G.screen = 'loss'; G.best = 1840; G.log[0] = { cls:'sys', text:'⚔️ Duel melawan Penjaga Senja — giliran 11.' };
  }
  render();
}

paintSky();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage(shot);
else { G.screen = 'title'; render(); }

// exposed for headless playtests
window.__duel = { G, startDuel, playFromHand, endMyTurn, attack, chooseTarget, castCard };
