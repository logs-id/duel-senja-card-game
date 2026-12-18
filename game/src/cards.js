// Card pool for Duel Senja: twilight creatures, guardians and spells.
// Every card carries an element (its suit), a mana cost, and for creatures
// attack/health plus a keyword ability. Rarity drives the frame colour.

export const ELEMENTS = {
  api:    { label: 'Api',    icon: '🔥', hue: 'linear-gradient(160deg,#7a1e12,#c2410c 55%,#f59e0b)' },
  air:    { label: 'Air',    icon: '💧', hue: 'linear-gradient(160deg,#0c2a4d,#0369a1 55%,#22d3ee)' },
  tanah:  { label: 'Tanah',  icon: '🌿', hue: 'linear-gradient(160deg,#1a2e12,#3f6212 55%,#a3e635)' },
  petir:  { label: 'Petir',  icon: '⚡', hue: 'linear-gradient(160deg,#3b2a06,#a16207 55%,#facc15)' },
  bayang: { label: 'Bayang', icon: '🌙', hue: 'linear-gradient(160deg,#1e1040,#6d28d9 55%,#e879f9)' },
  cahaya: { label: 'Cahaya', icon: '☀️', hue: 'linear-gradient(160deg,#4a2c07,#d97706 55%,#fde68a)' },
};

export const KEYWORDS = {
  guard:  { label: '🛡️ Penjaga', text: 'Musuh harus menyerang kartu ini dulu.' },
  swift:  { label: '💨 Kilat',   text: 'Bisa langsung menyerang saat dimainkan.' },
  venom:  { label: '☠️ Bisa',    text: 'Menghancurkan makhluk apa pun yang dilukainya.' },
  thorns: { label: '🌵 Duri',    text: 'Penyerangnya menerima 2 kerusakan.' },
  drain:  { label: '🩸 Hisap',   text: 'Kerusakan yang diberikan memulihkan pahlawanmu.' },
};

// kind: 'creature' | 'spell'. spell: {effect, amount}
export const CARD_POOL = [
  { id:'kunang',   name:'Kunang Senja',      element:'cahaya', kind:'creature', cost:1, atk:2, hp:1, art:'✨', rarity:'umum',    text:'Cahaya kecil yang tak pernah padam.' },
  { id:'tikus',    name:'Tikus Pasar',       element:'tanah',  kind:'creature', cost:1, atk:1, hp:2, art:'🐀', rarity:'umum',    text:'Selalu menemukan jalan pulang.' },
  { id:'kelelawar',name:'Kelelawar Gua',     element:'bayang', kind:'creature', cost:2, atk:3, hp:1, art:'🦇', rarity:'umum',    keyword:'swift', text:'Menyambar sebelum lonceng berbunyi.' },
  { id:'kodok',    name:'Kodok Rawa',        element:'air',    kind:'creature', cost:2, atk:1, hp:4, art:'🐸', rarity:'umum',    keyword:'guard', text:'Duduk. Menunggu. Tak bergeser.' },
  { id:'rubah',    name:'Rubah Jingga',      element:'api',    kind:'creature', cost:2, atk:2, hp:2, art:'🦊', rarity:'umum',    text:'Ekornya menyala seperti obor festival.' },
  { id:'ular',     name:'Ular Berbisa',      element:'tanah',  kind:'creature', cost:2, atk:1, hp:2, art:'🐍', rarity:'langka',  keyword:'venom', text:'Satu gigitan cukup, sebesar apa pun lawannya.' },
  { id:'burhan',   name:'Burung Hantu',      element:'bayang', kind:'creature', cost:3, atk:3, hp:3, art:'🦉', rarity:'umum',    text:'Melihat semua kartu yang disembunyikan malam.' },
  { id:'kura',     name:'Kura Batu',         element:'tanah',  kind:'creature', cost:3, atk:1, hp:6, art:'🐢', rarity:'umum',    keyword:'guard', text:'Cangkangnya adalah benteng berjalan.' },
  { id:'serigala', name:'Serigala Abu',      element:'bayang', kind:'creature', cost:3, atk:4, hp:2, art:'🐺', rarity:'umum',    text:'Melolong sekali, kawanan menjawab.' },
  { id:'kaktus',   name:'Kaktus Penjaga',    element:'tanah',  kind:'creature', cost:3, atk:2, hp:4, art:'🌵', rarity:'langka',  keyword:'thorns', text:'Peluk dia, kalau berani.' },
  { id:'gurita',   name:'Gurita Pelabuhan',  element:'air',    kind:'creature', cost:4, atk:3, hp:5, art:'🐙', rarity:'langka',  text:'Delapan lengan, delapan rencana.' },
  { id:'harimau',  name:'Harimau Senja',     element:'api',    kind:'creature', cost:4, atk:5, hp:3, art:'🐯', rarity:'langka',  text:'Lorengnya adalah bayangan terakhir matahari.' },
  { id:'lintah',   name:'Lintah Rawa Hitam', element:'bayang', kind:'creature', cost:4, atk:3, hp:4, art:'🪱', rarity:'langka',  keyword:'drain', text:'Ia kenyang, kau sembuh.' },
  { id:'elang',    name:'Elang Petir',       element:'petir',  kind:'creature', cost:5, atk:5, hp:4, art:'🦅', rarity:'langka',  keyword:'swift', text:'Petir selalu datang sesudahnya.' },
  { id:'badak',    name:'Badak Besi',        element:'tanah',  kind:'creature', cost:5, atk:4, hp:7, art:'🦏', rarity:'langka',  keyword:'guard', text:'Dinding yang bisa berjalan ke arahmu.' },
  { id:'nagaair',  name:'Naga Muara',        element:'air',    kind:'creature', cost:6, atk:6, hp:6, art:'🐉', rarity:'epik',    text:'Sungai berbelok menghindarinya.' },
  { id:'phoenix',  name:'Phoenix Fajar',     element:'api',    kind:'creature', cost:7, atk:7, hp:5, art:'🔥', rarity:'epik',    keyword:'swift', text:'Mati kemarin. Kembali hari ini. Marah.' },
  { id:'raksasa',  name:'Raksasa Langit',    element:'petir',  kind:'creature', cost:8, atk:8, hp:8, art:'🌩️', rarity:'legenda', keyword:'guard', text:'Awan adalah topinya.' },
  { id:'dewi',     name:'Dewi Senja',        element:'cahaya', kind:'creature', cost:9, atk:9, hp:9, art:'🌇', rarity:'legenda', keyword:'drain', text:'Setiap matahari terbenam adalah salamnya.' },

  { id:'panah',    name:'Panah Api',         element:'api',    kind:'spell', cost:2, art:'🏹', rarity:'umum',   spell:{effect:'damage', amount:3}, text:'Berikan 3 kerusakan ke target mana pun.' },
  { id:'sembuh',   name:'Embun Penyembuh',   element:'air',    kind:'spell', cost:2, art:'💧', rarity:'umum',   spell:{effect:'heal', amount:6},   text:'Pulihkan 6 nyawa pahlawanmu.' },
  { id:'bisik',    name:'Bisikan Angin',     element:'bayang', kind:'spell', cost:2, art:'🍃', rarity:'umum',   spell:{effect:'draw', amount:2},   text:'Ambil 2 kartu.' },
  { id:'perisai',  name:'Perisai Cahaya',    element:'cahaya', kind:'spell', cost:3, art:'🛡️', rarity:'langka', spell:{effect:'shield', amount:8}, text:'Dapatkan 8 perisai (menyerap kerusakan).' },
  { id:'badai',    name:'Badai Petir',       element:'petir',  kind:'spell', cost:5, art:'⛈️', rarity:'epik',   spell:{effect:'aoe', amount:3},    text:'3 kerusakan ke SEMUA makhluk musuh.' },
  { id:'meteor',   name:'Meteor Senja',      element:'api',    kind:'spell', cost:6, art:'☄️', rarity:'epik',   spell:{effect:'damage', amount:7}, text:'Berikan 7 kerusakan ke target mana pun.' },
];

export const OPPONENTS = [
  { name:'Penjaga Gerbang', title:'Tier 1 · Pemanasan', face:'🧙', hp:24, skill:0.35,
    deckBias:['kunang','tikus','kodok','rubah','burhan','kura','serigala','panah','sembuh'],
    taunt:'“Gerbang senja tak terbuka untuk sembarang orang.”' },
  { name:'Ratu Bayang', title:'Tier 2 · Ujian', face:'👸', hp:30, skill:0.65,
    deckBias:['kelelawar','ular','kaktus','gurita','harimau','lintah','elang','badai','bisik','perisai'],
    taunt:'“Malam adalah mejaku, dan kau tamu yang terlambat.”' },
  { name:'Penjaga Senja', title:'Tier 3 · Final', face:'👑', hp:36, skill:0.9,
    deckBias:['harimau','elang','badak','nagaair','phoenix','raksasa','dewi','meteor','badai','perisai'],
    taunt:'“Aku menjaga matahari terbenam. Coba rebut cahayanya.”' },
];

let uid = 0;
export function makeCard(defId) {
  const def = CARD_POOL.find((c) => c.id === defId);
  return { ...def, uid: ++uid, hpNow: def.hp ?? null, ready: false, sick: true };
}

export function buildDeck(biasIds, rng) {
  const ids = [];
  for (const c of CARD_POOL) {
    const copies = biasIds.includes(c.id) ? 3 : (c.rarity === 'legenda' ? 1 : 2);
    for (let i = 0; i < copies; i++) ids.push(c.id);
  }
  // trim to a 30-card deck, keeping a sane mana curve
  const deck = ids.map(makeCard);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 30);
}
