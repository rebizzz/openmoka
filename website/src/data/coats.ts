export interface Coat {
  id: string;
  name: string;
  image: string;
  blurb: string;
}

export const COATS: Coat[] = [
  {
    id: 'calico',
    name: 'Calico',
    image: 'calico.webp',
    blurb: 'Patchwork orange, ink and cream — the default desk supervisor.',
  },
  {
    id: 'black',
    name: 'Black',
    image: 'cat.webp',
    blurb: 'A glossy midnight cat with bright lime eyes and soft ink outlines.',
  },
  {
    id: 'tuxedo',
    name: 'Tuxedo',
    image: 'tuxedo.webp',
    blurb: 'Dressed for the occasion, even when the occasion is a 25-minute sprint.',
  },
  {
    id: 'ginger',
    name: 'Ginger',
    image: 'ginger.webp',
    blurb: 'Warm marmalade stripes and a cream bib for slow afternoons.',
  },
  {
    id: 'tabby',
    name: 'Grey tabby',
    image: 'tabby.webp',
    blurb: 'Gentle grey stripes, tidy whiskers, extremely serious about deadlines.',
  },
  {
    id: 'white',
    name: 'White',
    image: 'white.webp',
    blurb: 'A fluffy cloud of a cat with ice-blue eyes and pink ears.',
  },
  {
    id: 'siamese',
    name: 'Siamese',
    image: 'siamese.webp',
    blurb: 'Cream coat, dark points and a royal amount of side-eye.',
  },
  {
    id: 'blue',
    name: 'Russian Blue',
    image: 'blue.webp',
    blurb: 'Velvety slate fur and sea-green eyes for a calm desk.',
  },
  {
    id: 'tortoiseshell',
    name: 'Tortoiseshell',
    image: 'tortoiseshell.webp',
    blurb: 'Marbled amber and espresso patches, each one a little different.',
  },
  {
    id: 'longhair',
    name: 'Fluffy longhair',
    image: 'longhair.webp',
    blurb: 'Extra floof, extra tail, extra gentle encouragement.',
  },
];
