// The app's look, expressed as an Astryx theme: the dark card, the green accent,
// pill-shaped controls and the Manrope font. Components take their colours,
// shapes and sizes from here, so change the look in this file and not per page.
import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

const GREEN = '#1ed760';
const CARD = '#2c2d31';
const MUTED = '#797a7e';
const CONTROL_SHADOW = 'rgba(0, 0, 0, 0.35) 0px 5px 15px';

export const soundscraperTheme = defineTheme({
  name: 'soundscraper',
  extends: neutralTheme,

  typography: {
    // 16px text, as the app has always had (Astryx starts from 14px)
    scale: { base: 16, ratio: 1.2 },
    body: { family: 'Manrope', fallbacks: 'sans-serif' },
    heading: { family: 'Manrope', fallbacks: 'sans-serif' },
  },

  // Colours are [light, dark] pairs. The card is dark; the one light area is the
  // white link box, which sits inside its own <Theme mode="light">.
  tokens: {
    '--color-accent': GREEN,
    '--color-on-accent': '#ffffff',
    '--color-text-accent': GREEN,
    '--color-icon-accent': GREEN,
    '--color-background-body': ['#ffffff', CARD],
    '--color-background-surface': ['#ffffff', CARD],
    '--color-background-card': ['#ffffff', CARD],
    '--color-text-primary': ['#000000', '#eeeeee'],
    '--color-text-secondary': ['#757575', MUTED],
    '--color-icon-primary': ['#000000', '#eeeeee'],
    '--color-icon-secondary': ['#757575', '#b3b3b3'],
    // the three download states: ready (accent green), working, saved
    '--color-icon-yellow': '#fad430',
    '--color-icon-purple': '#7e78ff',
    // control heights: round icon buttons are md, the link box and its button are lg
    '--size-element-md': '40px',
    '--size-element-lg': '50px',
    // the page title
    '--text-heading-1-size': '2rem',
    '--text-heading-1-weight': '600',
  },

  // The base theme switches to a tighter text scale on touch screens narrower than 1024px
  // (its title drops to 26px). This app is one design at every size, magnified on tablets,
  // so the same condition puts the normal scale back.
  adaptations: {
    rules: [
      {
        when: { pointer: 'coarse', width: { below: 'lg' } },
        value: {
          typography: { scale: { base: 16, ratio: 1.2 } },
          tokens: { '--text-heading-1-size': '2rem' },
        },
      },
    ],
  },
  components: {
    button: {
      base: { borderRadius: '9999px' },
      'variant:primary': {
        textTransform: 'uppercase',
        fontWeight: '700',
        boxShadow: CONTROL_SHADOW,
      },
    },
    'text-input': {
      base: {
        borderRadius: '9999px',
        borderWidth: '0',
        paddingInline: '20px',
        boxShadow: CONTROL_SHADOW,
      },
    },
    // the app's icons are drawn at 30px inside its 40px round buttons
    icon: {
      'size:lg': { width: '30px', height: '30px' },
    },
    spinner: {
      // inside a round button, while a track downloads
      'size:sm': { '--spinner-diameter': '20px', '--spinner-stroke-width': '3px' },
      // over the card, while a playlist loads
      'size:xl': { '--spinner-diameter': '44px', '--spinner-stroke-width': '5px' },
    },
  },
});
