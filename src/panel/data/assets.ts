// Static panel model data and visual asset maps.
export const PAGES = [
  ['timer', 'Timer'],
  ['stats', 'Stats'],
  ['cat', 'Your cat'],
  ['sound', 'Sounds'],
  ['guard', 'Focus guard'],
  ['settings', 'Settings'],
];

export const NAV_ICONS: Record<string, [string, string]> = {
  timer: ['#ff8a3d', '<path d="M10 3h4" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="13.5" r="7" fill="#fff"/><path d="M12 13.5V9.8" stroke="#ff8a3d" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="13.5" r="1.4" fill="#ff8a3d"/>'],
  stats: ['#f5b324', '<rect x="5" y="12.5" width="3.4" height="6.5" rx="1.2" fill="#fff"/><rect x="10.3" y="8.5" width="3.4" height="10.5" rx="1.2" fill="#fff"/><rect x="15.6" y="5" width="3.4" height="14" rx="1.2" fill="#fff"/>'],
  cat: ['#f0679a', '<path d="M5 19.2V6.3c0-.6.7-.9 1.1-.5L9.6 9h4.8l3.5-3.2c.4-.4 1.1-.1 1.1.5v12.9c0 .4-.3.8-.8.8H5.8c-.5 0-.8-.4-.8-.8z" fill="#fff"/><circle cx="9.4" cy="13.6" r="1.25" fill="#f0679a"/><circle cx="14.6" cy="13.6" r="1.25" fill="#f0679a"/><path d="M11.2 16.2h1.6l-.8.8z" fill="#f0679a"/>'],
  sound: ['#34b36b', '<path d="M4.5 9.6v4.8c0 .5.4.9.9.9h2.7l4.1 3.5c.5.4 1.3.1 1.3-.6V5.8c0-.7-.8-1-1.3-.6L8.1 8.7H5.4c-.5 0-.9.4-.9.9z" fill="#fff"/><path d="M16.3 9.2a4 4 0 0 1 0 5.6M18.6 6.9a7.3 7.3 0 0 1 0 10.2" stroke="#fff" stroke-width="1.9" stroke-linecap="round" fill="none"/>'],
  guard: ['#3d8fe0', '<path d="M12 3.2l6.6 2.5c.4.1.6.5.6.9v4.7c0 4.4-2.8 7.4-6.9 9.1-.2.1-.4.1-.6 0-4.1-1.7-6.9-4.7-6.9-9.1V6.6c0-.4.2-.8.6-.9z" fill="#fff"/><ellipse cx="12" cy="14.2" rx="2.4" ry="2" fill="#3d8fe0"/><circle cx="9.2" cy="11.3" r="1" fill="#3d8fe0"/><circle cx="11" cy="9.6" r="1" fill="#3d8fe0"/><circle cx="13" cy="9.6" r="1" fill="#3d8fe0"/><circle cx="14.8" cy="11.3" r="1" fill="#3d8fe0"/>'],
  settings: ['#8e8e93', '<path d="M10.14 5.98L10.61 3.92H13.39L13.86 5.98L14.94 6.43L16.73 5.30L18.70 7.27L17.57 9.06L18.02 10.14L20.08 10.61V13.39L18.02 13.86L17.57 14.94L18.70 16.73L16.73 18.70L14.94 17.57L13.86 18.02L13.39 20.08H10.61L10.14 18.02L9.06 17.57L7.27 18.70L5.30 16.73L6.43 14.94L5.98 13.86L3.92 13.39V10.61L5.98 10.14L6.43 9.06L5.30 7.27L7.27 5.30L9.06 6.43Z" fill="#fff" stroke="#fff" stroke-width=".6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.9" fill="#8e8e93"/>'],
};

export const COAT_IMG: Record<string, string> = {
  Black: 'cat',
  Ginger: 'ginger',
  'Grey tabby': 'tabby',
  Tuxedo: 'tuxedo',
  White: 'white',
  Siamese: 'siamese',
  'Russian Blue': 'blue',
  Calico: 'calico',
  Tortoiseshell: 'tortoiseshell',
  'Fluffy longhair': 'longhair',
};

export const COAT_FALLBACK: Record<string, string> = {
  Black: '#18161C',
  Tuxedo: '#18161C',
  Ginger: '#E58A3A',
  'Grey tabby': '#8C939E',
  White: '#F6F3EE',
  Siamese: '#EFE3D2',
  'Russian Blue': '#7D8B9E',
  Calico: '#FFF5EB',
  Tortoiseshell: '#2B211E',
  'Fluffy longhair': '#9BA3AF',
};

export const ACC_IDS: Record<string, string> = {
  'Berry beret': 'beret',
  'Daisy clip': 'flower',
  'Honey crown': 'crown',
  'Tiny top hat': 'tophat',
  'Cable-knit beanie': 'beanie',
  'Bucket hat': 'bucket',
  'Chef hat': 'chef',
  'Straw sunhat': 'sunhat',
  'Round glasses': 'glasses',
  'Tortoiseshell frames': 'square',
  'Ink sunglasses': 'shades',
  'Cherry cat-eyes': 'catseye',
  'Lilac hex frames': 'hexframes',
  'Brass monocle': 'monocle',
  'Aviator goggles': 'goggles',
  'Pirate eyepatch': 'eyepatch',
  'Rose bow': 'bow',
  'Denim bandana': 'bandana',
  'Striped scarf': 'scarf',
  'Bell collar': 'bell',
  'Pinstripe tie': 'tie',
  'Pearl necklace': 'pearls',
  'Crescent pendant': 'moon',
  'Sailor collar': 'sailor',
};

export const DESK_COL: Record<string, Record<string, Array<string | string[] | null>>> = {
  kb: {
    Classic: ['#38353C', '#F3EEE4', '#F2B347'],
    Snow: ['#E2E6EC', '#FFFFFF', '#5C9FE8'],
    Sakura: ['#EC93A9', '#FFE4EA', '#DE5C7E'],
    Matcha: ['#7FA26A', '#E9F2DF', '#557F40'],
    Ocean: ['#2E4A72', '#CFE3F7', '#EE6A48'],
    Retro: ['#DCD2B8', '#BDB4A0', '#B83B37'],
    Carbon: ['#1F1E24', '#4A4850', '#3CC796'],
    Lavender: ['#A891DE', '#F1EBFC', '#8668D6'],
  },
  mouse: {
    Classic: [['#FFFFFA', '#F2EEE6', '#D9D1C3', '#B9AFA1'], '#9C9185', '#B6ADA1', '#C8BFB2', '#8F887D', null],
    Black: [['#6B6873', '#45434B', '#2E2C33', '#1B1A1F'], '#121115', '#18171B', '#3A3840', '#77727F', ['#55525C', '#2E2C33']],
    Pink: [['#FFF4F6', '#FFD3DD', '#F4AFC0', '#D98A9E'], '#B66B7E', '#D58FA0', '#EAB0BF', '#B86A7E', ['#F4A9BB', '#CF7F95']],
    Mint: [['#F4FFF9', '#CDEFDD', '#A8DCC0', '#82C2A0'], '#5E9E7D', '#7FB898', '#A4D6BA', '#5E9E7D', ['#8FCFAE', '#629F82']],
    Blue: [['#F2F8FF', '#CFE2FA', '#A8C6EE', '#7FA4D6'], '#5C7FB1', '#7F9FCC', '#A7C2E8', '#55779F', ['#8DB2E3', '#6286B8']],
    Lilac: [['#FBF7FF', '#E6DAF7', '#CDB9EE', '#AE97D8'], '#8670B2', '#A28DCB', '#CDB9EE', '#7D67A8', ['#B9A3E6', '#8E77C2']],
    Navy: [['#E6EEF9', '#9FB4D3', '#5C77A0', '#3A527A'], '#25385A', '#4A628A', '#8BA2C6', '#2E4468', ['#3F5880', '#253A5C']],
    Peach: [['#FFF8F2', '#FFDCC6', '#F7BC9C', '#DE9A78'], '#B8735A', '#D9997C', '#F0BFA6', '#B36F55', ['#F4A882', '#CF8160']],
  },
  clock: {
    Classic: ['#F3ECDF', '#BFB3A0', '#B9C4A4', '#2F3A2A'],
    Ocean: ['#3B5A86', '#1B2F4D', '#DCEBFA', '#23395B'],
    'Alarm clock': ['#EAE3D7', '#9C9284', '#2B2A30', '#FFB547', '<path d="M6 8 A6 6 0 0 1 14 3 Z M38 8 A6 6 0 0 0 30 3 Z" fill="#C9BFAF"/><path d="M11 26 L8 29 M33 26 L36 29" stroke="#9C9284" stroke-width="1.8" stroke-linecap="round"/>'],
    Wooden: ['#B88258', '#7A4E30', '#3A2618', '#FFB066'],
    Night: ['#2F2D36', '#111015', '#0F0E12', '#FF5A4E'],
    Mint: ['#A9E0C6', '#5FA888', '#1F3B32', '#7CF2C0'],
    Lavender: ['#D6C8F3', '#9A84C7', '#FBF8FF', '#6B55A6'],
    'Cat ears': ['#FBD2DC', '#D38A9E', '#FFF8FA', '#B5506B', '<path d="M7 7 L9 0 L15 5Z M37 7 L35 0 L29 5Z" fill="#F7C3D0" stroke="#D38A9E" stroke-width=".7" stroke-linejoin="round"/>'],
  },
};

export const NOTE_STYLES = [
  ['classic', 'Classic'],
  ['hand', 'Handwritten'],
  ['pin', 'Pushpin'],
  ['progress', 'Progress'],
  ['stack', 'Stack'],
];

export const NOTE_COLORS: Record<string, string[]> = {
  yellow: ['#FFEC9E', '#FFE27A', '#F5D262', '#EDC54F', '#4A3B12'],
  pink: ['#FFD6E0', '#FFB8C9', '#F7A6B9', '#EE93A8', '#5E2232'],
  mint: ['#D4F5E2', '#B5EBCB', '#A1DEBB', '#8ED1AA', '#1F4A33'],
  blue: ['#D8E9FF', '#BCD8FB', '#A9CAF2', '#95BAE8', '#1E3756'],
  peach: ['#FFE1CC', '#FFC9A3', '#F7B88C', '#EEA676', '#5A2E12'],
};

export const CLOUD = '<path d="M7 15.5a4 4 0 0 1-.4-8A5.2 5.2 0 0 1 16.6 8 3.8 3.8 0 0 1 17 15.5z"/>';
export const AMBG: Array<[string, Array<[string, string, string]>]> = [
  [
    'Nature',
    [
      ['rain', 'Rain', CLOUD + '<path d="M9 18.5 8 21M12.5 18.5l-1 2.5M16 18.5l-1 2.5"/>'],
      ['thunder', 'Thunder', CLOUD + '<path d="m12.5 16-2 3h3l-2 3"/>'],
      ['ocean', 'Ocean waves', '<path d="M3 8.5c1.5 0 1.5-1.5 3-1.5s1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5M3 13c1.5 0 1.5-1.5 3-1.5s1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5"/>'],
      ['birds', 'Birdsong', '<path d="M2.5 9.5c1.6-1.6 3.2-1.6 4.8 0 1.6-1.6 3.2-1.6 4.8 0M11.5 15.5c1.6-1.6 3.2-1.6 4.8 0 1.6-1.6 3.2-1.6 4.8 0"/>'],
      ['grass', 'Grassland', '<path d="M3 20h18M5 20c.5-4 0-7-1.5-10M8.5 20c0-5 1.5-8.5 4.5-11M12 20c0-3.5-1-6.5-3-9M15.5 20c0-4.5 1-7.5 4-9.5"/>'],
      ['paddy', 'Paddy field', '<path d="M3 19c2 0 2-1 4.5-1s2.5 1 4.5 1 2-1 4.5-1 2.5 1 4.5 1M9 16V5M9 8 7 6.5M9 11.5l2-1.5M15 16V7M15 10l-2-1.5"/>'],
      ['stream', 'Stream', '<path d="M8 3c-1.5 4 5 5 3.5 9S6 17 7.5 21M14 3c-1.5 4 5 5 3.5 9S12 17 13.5 21"/>'],
      ['fire', 'Fireplace', '<path d="M12 21c-3.5 0-6-2.4-6-5.6 0-3 2-4.4 3-7 .8 1.6 1.8 2.4 2.6 2.6C11.8 8 12.6 5 15 3c0 3.5 3 5.5 3 9.8 0 4.6-2.5 8.2-6 8.2z"/>'],
    ],
  ],
  [
    'Noise',
    [
      ['white', 'White noise', '<path d="M3 12h2l1.3-5 2 10 2-12 2 14 2-10 2 7 1.2-4H21"/>'],
      ['brown', 'Brown noise', '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>'],
    ],
  ],
];
export const AMBI: Record<string, { n: string; ic: string }> = Object.fromEntries(
  AMBG.flatMap(([, l]) => l.map(([id, n, ic]) => [id, { n, ic }]))
);
export const MIXES: Array<[string, Record<string, number>]> = [
  ['Rainy night', { rain: 50, thunder: 30, fire: 25 }],
  ['Deep focus', { brown: 45, rain: 40 }],
  ['Seaside', { ocean: 55, birds: 15 }],
  ['Countryside', { birds: 40, grass: 40, paddy: 20 }],
  ['By the fire', { fire: 55, rain: 20 }],
  ['Evening fields', { paddy: 50, grass: 25 }],
];

