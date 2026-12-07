// Brand theme (see assets/meetfind-colors.md).
//
// The UI is written with Tailwind's `gray`, `blue`, `white` and status classes.
// Instead of renaming them everywhere, they are redefined here on top of CSS
// variables that follow the system color scheme.
const plugin = require('tailwindcss/plugin');
const colors = require('tailwindcss/colors');

const brand = {
  midnight: '#111827',
  mint: '#52E4BC',
  blue: '#80A7FF',
  snow: '#F8FAFC',
};

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const scale = (values) => Object.fromEntries(STEPS.map((step, i) => [step, values[i]]));

const neutral = {
  light: scale(['#F8FAFC', '#F1F5F9', '#E2E8F0', '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#334155', '#1E293B', '#111827', '#0B101B']),
  dark: scale(['#151D2C', '#222E40', '#2D394B', '#3B485C', '#64748B', '#94A3B8', '#A9B7CB', '#CBD5E1', '#E2E8F0', '#F8FAFC', '#FFFFFF']),
};

// `blue` is the accent. Text, borders and rings use darker teals on light
// backgrounds because Mint on Snow does not have enough contrast.
const accent = {
  light: scale(['#ECFDF7', '#D3F9EC', '#A9F2DB', '#7EEBCB', '#14A583', '#0F8F73', '#0F766E', '#115E59', '#115E59', '#134E4A', '#042F2E']),
  dark: scale(['#10302F', '#14403C', '#1B574E', '#247262', '#38BF9C', '#52E4BC', '#52E4BC', '#7EEBCB', '#A9F2DB', '#D3F9EC', '#ECFDF7']),
};

const STATUS = ['red', 'green', 'yellow', 'amber', 'orange', 'purple'];
// Pale backgrounds/borders ("tint") and strong text ("ink"): light step -> dark step.
const TINT_IN_DARK = { 50: 950, 100: 900, 200: 800, 300: 700 };
const INK_IN_DARK = { 600: 400, 700: 300, 800: 200, 900: 100 };

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const ref = (name) => `rgb(var(--${name}) / <alpha-value>)`;

function variables(mode) {
  const vars = { '--surface': channels(mode === 'dark' ? '#1B2636' : '#FFFFFF') };
  for (const step of STEPS) {
    vars[`--gray-${step}`] = channels(neutral[mode][step]);
    vars[`--accent-${step}`] = channels(accent[mode][step]);
  }
  for (const family of STATUS) {
    for (const [step, darkStep] of Object.entries(TINT_IN_DARK)) {
      vars[`--${family}-tint-${step}`] = channels(colors[family][mode === 'dark' ? darkStep : step]);
    }
    for (const [step, darkStep] of Object.entries(INK_IN_DARK)) {
      vars[`--${family}-ink-${step}`] = channels(colors[family][mode === 'dark' ? darkStep : step]);
    }
  }
  return vars;
}

const refs = (steps, name) => Object.fromEntries(steps.map((step) => [step, ref(`${name}-${step}`)]));
const perFamily = (steps, kind) =>
  Object.fromEntries(STATUS.map((family) => [family, refs(steps, `${family}-${kind}`)]));

module.exports = {
  colors: {
    brand,
    gray: refs(STEPS, 'gray'),
    blue: refs(STEPS, 'accent'),
  },
  // Overrides that apply to a single kind of utility.
  backgroundColor: {
    white: ref('surface'),
    ...perFamily([50, 100, 200], 'tint'),
    // Solid accent fills stay Mint in both modes; pair them with `text-brand-midnight`.
    blue: { 400: '#7EEBCB', 500: brand.mint, 600: brand.mint, 700: '#38D3A9' },
  },
  borderColor: perFamily([100, 200, 300], 'tint'),
  gradientColorStops: perFamily([50, 100], 'tint'),
  textColor: perFamily([600, 700, 800, 900], 'ink'),
  plugin: plugin(({ addBase }) => {
    addBase({
      ':root': variables('light'),
      '@media (prefers-color-scheme: dark)': { ':root': variables('dark') },
    });
  }),
};
