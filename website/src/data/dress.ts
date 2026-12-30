export interface DressItem {
  value: string;
  label: string;
  swatch?: string[];
}

export interface DressTab {
  id: 'headwear' | 'eyewear' | 'neckwear' | 'kb' | 'mouse' | 'clock';
  label: string;
  items: DressItem[];
}

export const DRESS_TABS: DressTab[] = [
  {
    id: 'headwear',
    label: 'Hats',
    items: [
      { value: 'beret', label: 'Berry beret' },
      { value: 'flower', label: 'Daisy clip' },
      { value: 'crown', label: 'Honey crown' },
      { value: 'tophat', label: 'Tiny top hat' },
      { value: 'beanie', label: 'Cable-knit beanie' },
      { value: 'bucket', label: 'Bucket hat' },
      { value: 'chef', label: 'Chef hat' },
      { value: 'sunhat', label: 'Straw sunhat' },
    ],
  },
  {
    id: 'eyewear',
    label: 'Glasses',
    items: [
      { value: 'glasses', label: 'Round glasses' },
      { value: 'square', label: 'Tortoiseshell frames' },
      { value: 'shades', label: 'Ink sunglasses' },
      { value: 'catseye', label: 'Cherry cat-eyes' },
      { value: 'hexframes', label: 'Lilac hex frames' },
      { value: 'monocle', label: 'Brass monocle' },
      { value: 'goggles', label: 'Aviator goggles' },
      { value: 'eyepatch', label: 'Pirate eyepatch' },
    ],
  },
  {
    id: 'neckwear',
    label: 'Neck',
    items: [
      { value: 'bow', label: 'Rose bow' },
      { value: 'bandana', label: 'Denim bandana' },
      { value: 'scarf', label: 'Striped scarf' },
      { value: 'bell', label: 'Bell collar' },
      { value: 'tie', label: 'Pinstripe tie' },
      { value: 'pearls', label: 'Pearl necklace' },
      { value: 'moon', label: 'Crescent pendant' },
      { value: 'sailor', label: 'Sailor collar' },
    ],
  },
  {
    id: 'kb',
    label: 'Keyboard',
    items: [
      { value: 'classic', label: 'Classic', swatch: ['#38353C', '#F3EEE4', '#F2B347'] },
      { value: 'snow', label: 'Snow', swatch: ['#E2E6EC', '#FFFFFF', '#5C9FE8'] },
      { value: 'sakura', label: 'Sakura', swatch: ['#EC93A9', '#FFE4EA', '#DE5C7E'] },
      { value: 'matcha', label: 'Matcha', swatch: ['#7FA26A', '#E9F2DF', '#557F40'] },
      { value: 'ocean', label: 'Ocean', swatch: ['#2E4A72', '#CFE3F7', '#EE6A48'] },
      { value: 'retro', label: 'Retro', swatch: ['#DCD2B8', '#BDB4A0', '#B83B37'] },
      { value: 'carbon', label: 'Carbon', swatch: ['#1F1E24', '#4A4850', '#3CC796'] },
      { value: 'lavender', label: 'Lavender', swatch: ['#A891DE', '#F1EBFC', '#8668D6'] },
    ],
  },
  {
    id: 'mouse',
    label: 'Mouse',
    items: [
      { value: 'classic', label: 'Classic', swatch: ['#FFFFFA', '#F2EEE6', '#B9AFA1'] },
      { value: 'black', label: 'Black', swatch: ['#6B6873', '#2E2C33', '#1B1A1F'] },
      { value: 'pink', label: 'Pink', swatch: ['#FFF4F6', '#FFD3DD', '#D98A9E'] },
      { value: 'mint', label: 'Mint', swatch: ['#F4FFF9', '#CDEFDD', '#82C2A0'] },
      { value: 'blue', label: 'Blue', swatch: ['#F2F8FF', '#CFE2FA', '#7FA4D6'] },
      { value: 'lilac', label: 'Lilac', swatch: ['#FBF7FF', '#E6DAF7', '#AE97D8'] },
      { value: 'navy', label: 'Navy', swatch: ['#E6EEF9', '#5C77A0', '#3A527A'] },
      { value: 'peach', label: 'Peach', swatch: ['#FFF8F2', '#FFDCC6', '#DE9A78'] },
    ],
  },
  {
    id: 'clock',
    label: 'Clock',
    items: [
      { value: 'classic', label: 'Classic', swatch: ['#F3ECDF', '#BFB3A0', '#B9C4A4'] },
      { value: 'ocean', label: 'Ocean', swatch: ['#3B5A86', '#1B2F4D', '#DCEBFA'] },
      { value: 'alarm', label: 'Alarm clock', swatch: ['#EAE3D7', '#9C9284', '#FFB547'] },
      { value: 'wood', label: 'Wooden', swatch: ['#B88258', '#7A4E30', '#3A2618'] },
      { value: 'night', label: 'Night', swatch: ['#2F2D36', '#111015', '#FF5A4E'] },
      { value: 'mint', label: 'Mint', swatch: ['#A9E0C6', '#5FA888', '#7CF2C0'] },
      { value: 'lavender', label: 'Lavender', swatch: ['#D6C8F3', '#9A84C7', '#6B55A6'] },
      { value: 'cat', label: 'Cat ears', swatch: ['#FBD2DC', '#D38A9E', '#B5506B'] },
    ],
  },
];
