// Heritage colours. Read them with useTheme() / makeStyles() (theme/ThemeProvider), never from here directly: a
// component that picks a set itself does not follow the light/dark setting.
const light = {
  brand: '#69BF70', // FILLS ONLY: 2.26:1 on white, never use as text on a light ground
  brandInk: '#FFFFFF', // text and icons over a photo with the scrim
  onBrand: '#0A0A0F', // text on the brand fill (8.73:1)
  brandStrong: '#2E7D32', // brand-coloured TEXT and icons
  brandSoft: '#E8F5E9', // tinted brand background
  chip: '#E8F5E9', // icon discs, avatar, selected tab
  onChip: '#2E7D32',
  ink: '#0A0A0F',
  onInk: '#FBF7EE', // text on an ink fill (cart bar, count badge)
  muted: '#6B614F',
  subtle: '#6B614F', // placeholders and chevrons
  bg: '#FBF7EE',
  surface: '#FFFFFF',
  field: '#F3ECDD', // neutral fill: skeleton bars, disabled and secondary buttons
  fieldBorder: '#8A7F69', // the edge of an input: 3:1 or better
  border: '#E4DAC6', // hairline, decorative
  danger: '#B3321F',
  onDanger: '#FFFFFF',
  unreadBg: '#F3F9EE',
  totalCard: '#17391B',
  onTotalCard: '#FFFFFF',
  totalCardSub: '#C4E6C8',
  noteBg: '#FDE8E7',
  noteFg: '#A12622',
  scrim: 'rgba(10,10,15,0.5)', // modal overlay, not a text colour
};

export type Colors = Record<keyof typeof light, string>;

const dark: Colors = {
  brand: '#69BF70',
  brandInk: '#FFFFFF',
  onBrand: '#0A0A0F',
  brandStrong: '#69BF70',
  brandSoft: '#1D2D20',
  chip: '#69BF70',
  onChip: '#0A0A0F',
  ink: '#EDEBE3',
  onInk: '#0E1710',
  muted: '#9DB1A1',
  subtle: '#9DB1A1',
  bg: '#0E1710',
  surface: '#17231A',
  field: '#223127',
  fieldBorder: '#5D7563',
  border: '#243428',
  danger: '#FF9B8F',
  onDanger: '#0A0A0F',
  unreadBg: '#1D2D20',
  totalCard: '#69BF70',
  onTotalCard: '#0A0A0F',
  totalCardSub: '#0A0A0F',
  noteBg: '#4A1816',
  noteFg: '#FF9C96',
  scrim: 'rgba(0,0,0,0.6)',
};

// Order status chips: every pair clears 5.7:1.
const lightStatus = {
  pending: { fg: '#8A5300', bg: '#FFF3D6' },
  preparing: { fg: '#0B5CAD', bg: '#E3F0FD' },
  delivering: { fg: '#5B2EA6', bg: '#EFE7FB' },
  delivered: { fg: '#1B5E20', bg: '#E4F4E6' },
  completed: { fg: '#1B5E20', bg: '#E4F4E6' },
  cancelled: { fg: '#4F4F4F', bg: '#EEEEEE' },
  delivery_failed: { fg: '#A12622', bg: '#FDE8E7' },
};

export type OrderStatus = keyof typeof lightStatus;
export type StatusColors = Record<OrderStatus, { fg: string; bg: string }>;

const darkStatus: StatusColors = {
  pending: { fg: '#F5C46B', bg: '#3A2D10' },
  preparing: { fg: '#8CC4FF', bg: '#10294A' },
  delivering: { fg: '#C7ADFA', bg: '#2A1D4A' },
  delivered: { fg: '#8ED996', bg: '#163820' },
  completed: { fg: '#8ED996', bg: '#163820' },
  cancelled: { fg: '#C9C9C9', bg: '#2B2B2B' },
  delivery_failed: { fg: '#FF9C96', bg: '#4A1816' },
};

export type Scheme = 'light' | 'dark';
export type Theme = { scheme: Scheme; color: Colors; status: StatusColors };

export const themes: Record<Scheme, Theme> = {
  light: { scheme: 'light', color: light, status: lightStatus },
  dark: { scheme: 'dark', color: dark, status: darkStatus },
};

// The static light set, for files not yet moved to useTheme(). Removed once none are left.
export const color = themes.light.color;
export const status = themes.light.status;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

// Circles are not here: use width / 2.
export const radius = {
  tag: 8, // chips, badges
  thumb: 10, // dish thumbnails
  ctl: 14, // buttons, inputs, steppers, banners
  card: 20, // cards, tab bar, sheets
  sm: 8, md: 14, lg: 20, pill: 14, // old names, removed with the static colours
} as const;

export const type = {
  display: 44, // Sign In
  title: 34, // screen title
  amount: 30, // the cart total
  h1: 28,
  cardLabel: 22,
  h2: 20,
  price: 17,
  control: 16, // button labels and typed text
  body: 15,
  caption: 14,
  secondary: 13,
  eyebrow: 12,
  micro: 12,
} as const;

// What a size needs besides fontSize. Line heights scale with the phone's text size, as fontSize does.
export const typeDetail: Partial<Record<keyof typeof type, { letterSpacing?: number; lineHeight?: number; textTransform?: 'uppercase' }>> = {
  display: { letterSpacing: -1.4, lineHeight: 48 },
  title: { letterSpacing: -1, lineHeight: 38 },
  amount: { letterSpacing: -0.6 },
  cardLabel: { letterSpacing: -0.4 },
  eyebrow: { letterSpacing: 1.7, textTransform: 'uppercase' },
};

export const shadow = {
  // hairlines, not shadows: only what floats over the page (tab bar, cart button, cart bar) has one
  bar: {
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
  },
  card: { elevation: 0 },
} as const;

export * from './layout';
