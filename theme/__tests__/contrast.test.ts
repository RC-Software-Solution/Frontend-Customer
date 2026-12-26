import { Colors, themes } from '@/theme';

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const AA = 4.5;

const textPairs: [keyof Colors, keyof Colors][] = [
  ['onBrand', 'brand'],
  ['brandStrong', 'surface'],
  ['brandStrong', 'bg'],
  ['brandStrong', 'brandSoft'],
  ['onChip', 'chip'],
  ['ink', 'surface'],
  ['ink', 'bg'],
  ['ink', 'field'],
  ['ink', 'brandSoft'],
  ['ink', 'unreadBg'],
  ['onInk', 'ink'],
  ['muted', 'surface'],
  ['muted', 'bg'],
  ['muted', 'field'],
  ['muted', 'unreadBg'],
  ['subtle', 'surface'],
  ['subtle', 'bg'],
  ['subtle', 'field'],
  ['danger', 'surface'],
  ['danger', 'bg'],
  ['onDanger', 'danger'],
  ['onTotalCard', 'totalCard'],
  ['totalCardSub', 'totalCard'],
  ['noteFg', 'noteBg'],
];

describe.each(Object.values(themes))('$scheme', ({ color, status }) => {
  test.each(textPairs)('%s on %s meets WCAG AA', (fg, bg) => {
    expect(contrast(color[fg], color[bg])).toBeGreaterThanOrEqual(AA);
  });

  test.each(Object.entries(status))('status chip "%s" meets WCAG AA', (_name, { fg, bg }) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  test.each(['surface', 'bg'] as const)('the input border stands out from %s (3:1)', (ground) => {
    expect(contrast(color.fieldBorder, color[ground])).toBeGreaterThanOrEqual(3);
  });
});

test('the brand fill is never used as text on a light ground (it cannot pass)', () => {
  expect(contrast(themes.light.color.brand, themes.light.color.surface)).toBeLessThan(AA);
});
