export interface SoundItem {
  id: string;
  label: string;
  icon: string;
}

export const SOUNDS: SoundItem[] = [
  { id: 'rain', label: 'Rain', icon: '<path d="M7 15h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.1 6.6 4.2 4.2 0 0 0 7 15Z"/><path d="M8 18.5l-1 2M12 18.5l-1 2M16 18.5l-1 2"/>' },
  { id: 'thunder', label: 'Thunder', icon: '<path d="M7 14h9a3.5 3.5 0 0 0 .5-6.95A5 5 0 0 0 7.2 6 3.8 3.8 0 0 0 7 14Z"/><path d="M12.5 13.5l-2.2 4h2.8l-1.4 4"/>' },
  { id: 'ocean', label: 'Ocean waves', icon: '<path d="M3 9c2.5-2 4.5-2 7 0s4.5 2 7 0 2.5-2 4-1M3 14c2.5-2 4.5-2 7 0s4.5 2 7 0 2.5-2 4-1M3 19c2.5-2 4.5-2 7 0s4.5 2 7 0 2.5-2 4-1"/>' },
  { id: 'birds', label: 'Birdsong', icon: '<path d="M4 15c3.5 0 5.5-2.5 6-6 2.5 2 5 2.5 8 1-1 4-4 7-8.5 7H5z"/><circle cx="17" cy="6" r="1.3"/><path d="M16.5 7.5l-2 1"/>' },
  { id: 'grass', label: 'Grassland', icon: '<path d="M4 20c0-6 1.5-10 4-14M9 20c0-5 .8-9 2.5-13M14 20c0-4 .5-7 2-11M19 20c0-3 .5-5 1.5-7M4 20h16"/>' },
  { id: 'paddy', label: 'Paddy field', icon: '<path d="M12 21V9M12 13c-3 0-5-2-6-5 3 0 5 1 6 4M12 16c3 0 5-2 6-5-3 0-5 1-6 4M12 10c-2-1-3-3-3-6 2 1 3 3 3 5M12 10c2-1 3-3 3-6-2 1-3 3-3 5"/>' },
  { id: 'stream', label: 'Stream', icon: '<path d="M4 7c3-2 5 2 8 0s5 2 8 0M4 12c3-2 5 2 8 0s5 2 8 0M4 17c3-2 5 2 8 0s5 2 8 0"/>' },
  { id: 'fire', label: 'Fireplace', icon: '<path d="M12 21c4 0 7-3 7-7 0-4-3-6-5-10-1 3-2 5-4 6-1-1-2-2-2-4-2 2-3 5-3 8 0 4 3 7 7 7Z"/><path d="M12 21c2 0 3-1.5 3-3.5S13 14 12 12c0 2-3 3-3 5.5S10 21 12 21Z"/>' },
  { id: 'white', label: 'White noise', icon: '<path d="M3 12h2l1.5-5 2 10 2-13 2 15 2-10 2.5 8 1-5H21"/>' },
  { id: 'brown', label: 'Brown noise', icon: '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>' },
];

export const MIXES: SoundItem[] = [
  { id: 'rainy-night', label: 'Rainy night', icon: '<path d="M5 14h9a3 3 0 0 0 .5-5.95A4.5 4.5 0 0 0 6 6.5 3.5 3.5 0 0 0 5 14Z"/><path d="M7 17l-1 3M12 17l-1 3"/>' },
  { id: 'deep-focus', label: 'Deep focus', icon: '<path d="M3 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/>' },
  { id: 'seaside', label: 'Seaside', icon: '<path d="M3 10c2.5-2 4.5-2 7 0s4.5 2 7 0M3 15c2.5-2 4.5-2 7 0s4.5 2 7 0"/><circle cx="18" cy="6" r="2"/>' },
  { id: 'countryside', label: 'Countryside', icon: '<path d="M4 19c0-5 1.5-9 4-12M10 19c0-4 .8-8 2.5-11M15 19c0-3 .5-6 2-9M4 19h16"/>' },
  { id: 'by-fire', label: 'By the fire', icon: '<path d="M12 20c3.5 0 6-2.5 6-6 0-3.5-2.5-5-4.5-9-1 3-2 4.5-3.5 5.5-.8-.8-1.5-1.8-1.5-3.5-1.8 2-2.5 4-2.5 7 0 3.5 2.5 6 6 6Z"/>' },
  { id: 'evening-fields', label: 'Evening fields', icon: '<path d="M12 20V8M12 12c-3 0-5-1.5-6-4 3 0 5 1 6 3.5M12 15c3 0 5-1.5 6-4-3 0-5 1-6 3.5M4 20h16"/>' },
];
