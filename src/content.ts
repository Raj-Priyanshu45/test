export const choices = [
  {
    name: 'Case',
    items: ['Grade 5 titanium', '18K rose gold', 'Black DLC titanium'],
    colors: ['#aab1b0', '#c58f69', '#4d5253'],
    extra: [0, 12000, 1800],
  },
  {
    name: 'Dial',
    items: ['Petrol', 'Graphite', 'Midnight blue', 'Champagne'],
    colors: ['#1d5453', '#414546', '#28425d', '#b29c71'],
    extra: [0, 0, 0, 0],
  },
  {
    name: 'Strap',
    items: ['Onyx calfskin', 'Chestnut calfskin', 'Atlantic textile'],
    colors: ['#312b26', '#654331', '#304445'],
    extra: [0, 0, 0],
  },
];
export type Selection = [number, number, number];
export const standard: Selection = [0, 0, 0];
export const price = (s: Selection) =>
  38000 + choices.reduce((sum, c, i) => sum + c.extra[s[i]], 0);
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
export const money = (value: number) => currency.format(value);
export const reference = (s: Selection) =>
  `HV–01.${['TI', 'RG', 'DL'][s[0]]}.${['PT', 'GR', 'MB', 'CH'][s[1]]}.${['ON', 'CT', 'AT'][s[2]]}`;
export const code = (selection: Selection) => reference(selection).replace('–', '-');
export const editions: Selection[] = choices[0].items.flatMap((_, material) =>
  choices[1].items.flatMap((_, dial) =>
    choices[2].items.map((_, strap) => [material, dial, strap] as Selection),
  ),
);
export const pieces = Array.from({ length: 88 }, (_, index) => String(index + 1).padStart(2, '0'));
export const taken = new Set(
  '02 03 05 07 08 11 12 13 17 19 22 24 26 29 33 37 41 44 48 52 55 60 66 77 88'.split(' '),
);
export const sanitize = (text: string) =>
  text
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 3);
export const inscription = (selection: Selection, piece: string, initials: string) =>
  `${reference(selection)} · Nº ${piece}/88${initials ? ' · ' + sanitize(initials) : ''}`;
export function readEdition(url: URL) {
  const key = url.searchParams.get('ref') ?? url.pathname.match(/^\/edition\/([^/]+)\/?$/)?.[1];
  const selection = editions.find((item) => code(item) === key?.replace('–', '-')) ?? standard;
  const piece = url.searchParams.get('n') ?? '01';
  return { selection, piece: pieces.includes(piece) && !taken.has(piece) ? piece : '01' };
}
export const finishNames = (selection: Selection) =>
  selection.map((index, group) => choices[group].items[index]).join(' / ');
export const proof = (selection: Selection) => `/art/finishes/${selection.join('')}.webp`;
export function publicLink(selection: Selection, piece: string, origin: string) {
  const url = new URL(`/edition/${code(selection)}/`, origin);
  url.searchParams.set('ref', code(selection));
  url.searchParams.set('n', piece);
  url.hash = 'configure';
  return url.href;
}
export const chapters = [
  [
    'Escapement',
    'One tooth at a time.',
    'The escape wheel rests against a polished ruby pallet. With each impulse, a single tooth clears the stone and the train advances.',
  ],
  [
    'Balance',
    'Eight beats a second.',
    'A free-sprung balance and its overcoil breathe at four hertz. Four timing masses on the rim let the watchmaker adjust its rate.',
  ],
  [
    'Tourbillon',
    'A minute in orbit.',
    'The balance and escapement travel inside a titanium cage. The bridge at six o’clock frames one complete revolution every minute.',
  ],
  [
    'Power reserve',
    'Three days on a wind.',
    'Two series-coupled barrels store 72 hours of running time. Turn the fluted crown until the winding resistance settles into a firm stop.',
  ],
];
export const craft = [
  [
    'Guilloché',
    'Dial engraving',
    'A rose engine cuts intersecting arcs into a brass blank. A translucent petrol lacquer lets the tool marks catch the light.',
  ],
  [
    'Anglage',
    'Bridge bevelling',
    'A boxwood lap and diamond paste bring each hand-filed chamfer to a continuous, narrow line of light.',
  ],
  [
    'Bleu de feu',
    'Heat-blued steel',
    'The screw heads are polished flat, then lifted from a brass hotplate at the moment the oxide turns cornflower blue.',
  ],
  [
    'Satinage',
    'Case finishing',
    'Straight-grained case flanks meet a mirror-polished bezel. The boundary is finished by hand after the lugs are shaped.',
  ],
  [
    'Cerclage',
    'Cage finishing',
    'Fine concentric strokes follow the balance rim. The watchmaker dresses the cage before matching its counterweights.',
  ],
];
export const specs = [
  ['Movement', 'HV–01, hand-wound mechanical'],
  ['Regulator', '60-second flying tourbillon'],
  ['Frequency', '28,800 vph · 4 Hz'],
  ['Power reserve', '72 hours · twin barrels'],
  ['Jewels', '31 functional rubies'],
  ['Case', '41 mm diameter · 10.8 mm thick'],
  ['Crystal', 'Box sapphire · sapphire exhibition back'],
  ['Water resistance', '5 bar / 50 metres'],
];
export const notes = [
  [
    'Dress the inside corner last. The polished line must reach the point without rounding it.',
    'Bench note 01 · Anglage',
  ],
  [
    'Read the petrol lacquer in north light. A cut should disappear when the dial is turned away.',
    'Bench note 02 · Dial room',
  ],
  [
    'Close the cage, then check it again. A trace of polish on the rim changes the poise.',
    'Bench note 03 · Regulation',
  ],
];
