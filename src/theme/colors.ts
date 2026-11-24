export const colors = {
  navy: '#0C2C38',
  navyLight: '#133E4E',
  background: '#EEF2F6',
  surface: '#FFFFFF',
  border: '#D8E1EB',
  emerald: '#0F766E',
  emeraldLight: '#0D9488',
  amber: '#B45309',
  amberLight: '#D97706',
  coral: '#FCA5A5',
  text: '#0F172A',
  placeholder: '#64748B',
} as const;

export const gradients = {
  login: [colors.navy, colors.navyLight, colors.background],
  primary: [colors.emerald, colors.emeraldLight],
  amber: [colors.amber, colors.amberLight],
  hero: [colors.navy, colors.emerald],
} as const;
