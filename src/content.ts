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
    '“I put the loupe down. You can follow the cage with the naked eye.”',
    'Iris Meier · collector, Basel',
  ],
  [
    '“In the window the dial was petrol. At the bench it was almost ink. I went back to the window.”',
    'Adrian Lau · collector, Hong Kong',
  ],
  [
    '“What stayed with me was the winding: three days stored in a crown small enough to disappear under a cuff.”',
    'Sofia Bellini · collector, Milan',
  ],
];
