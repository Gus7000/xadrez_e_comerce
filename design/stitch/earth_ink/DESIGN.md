---
name: Earth & Ink
colors:
  surface: '#fff8f5'
  surface-dim: '#e0d9d6'
  surface-bright: '#fff8f5'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#faf2ef'
  surface-container: '#f4ecea'
  surface-container-high: '#eee7e4'
  surface-container-highest: '#e8e1de'
  on-surface: '#1e1b1a'
  on-surface-variant: '#4e453e'
  inverse-surface: '#33302e'
  inverse-on-surface: '#f7efec'
  outline: '#80756d'
  outline-variant: '#d2c4bb'
  surface-tint: '#705a48'
  primary: '#1b0d03'
  on-primary: '#ffffff'
  primary-container: '#322213'
  on-primary-container: '#a08874'
  inverse-primary: '#ddc1ab'
  secondary: '#675c54'
  on-secondary: '#ffffff'
  secondary-container: '#ecddd2'
  on-secondary-container: '#6c6158'
  tertiary: '#05121a'
  on-tertiary: '#ffffff'
  tertiary-container: '#1a2730'
  on-tertiary-container: '#818e99'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#faddc6'
  primary-fixed-dim: '#ddc1ab'
  on-primary-fixed: '#27180a'
  on-primary-fixed-variant: '#564332'
  secondary-fixed: '#efe0d5'
  secondary-fixed-dim: '#d3c4b9'
  on-secondary-fixed: '#221a14'
  on-secondary-fixed-variant: '#4f453d'
  tertiary-fixed: '#d6e4f1'
  tertiary-fixed-dim: '#bac8d4'
  on-tertiary-fixed: '#101d26'
  on-tertiary-fixed-variant: '#3b4852'
  background: '#fff8f5'
  on-background: '#1e1b1a'
  surface-variant: '#e8e1de'
typography:
  headline-lg:
    fontFamily: Eb Garamond
    fontSize: 32px
    fontWeight: '500'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Eb Garamond
    fontSize: 24px
    fontWeight: '500'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1.4'
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  margin: 24px
---

# Earth & Ink Design System

## Brand & Style
Earth & Ink is a brand rooted in organic sophistication and academic clarity. The visual identity evokes a sense of heritage, stability, and thoughtful craftsmanship, targeting an audience that values depth, quiet luxury, and intellectual rigor.

The design style is a blend of **Minimalism** and **Corporate Modern**, leaning into a "New Heritage" aesthetic. It utilizes generous whitespace and a sophisticated serif-sans pairing to create a reading environment that feels both historic and contemporary. The tone is calm, professional, and deeply reliable.

## Colors
The color palette is anchored in earthy, desaturated tones that provide a low-fatigue user experience. 

- **Primary (#8a7360):** A warm, stony taupe used for key brand moments and primary actions. It suggests natural materials like linen or clay.
- **Secondary (#81756c):** A muted slate-brown that supports the primary color, used for secondary UI elements and accents.
- **Tertiary (#1a2730):** A deep, midnight charcoal that provides essential contrast for deep backgrounds or high-emphasis typography.
- **Neutral (#7b7674):** A balanced warm grey used for borders, inactive states, and structural foundations.

The system uses a **light** color mode, emphasizing a "paper-like" quality with soft off-white backgrounds rather than stark pure white.

## Typography
The typography strategy employs a classic serif for headlines to establish authority and a modern sans-serif for body copy to ensure maximum legibility.

- **Headlines:** *EB Garamond* provides a literary, timeless feel. Large headlines should be kept to a medium weight to maintain an elegant profile.
- **Body & Labels:** *Hanken Grotesk* offers a clean, geometric counterpoint. Its open apertures make it highly readable at smaller sizes and across various screen densities.

On mobile devices, larger headlines scale down to maintain visual balance within narrower viewports.

## Layout & Spacing
The layout follows a **fluid grid** philosophy with a disciplined 8px spatial rhythm. 

- **Desktop:** 12-column grid with 24px margins and 16px gutters.
- **Tablet:** 8-column grid with 24px margins.
- **Mobile:** 4-column grid with 16px margins.

Spacing is used to create "grouping through proximity." Larger gaps are encouraged between distinct sections to maintain the minimalist, airy feel of the brand.

## Elevation & Depth
Depth is communicated through **tonal layers** and **low-contrast outlines** rather than heavy shadows. 

- **Surfaces:** Use subtle shifts in background color to indicate elevation.
- **Shadows:** When necessary for functional depth, use very soft, diffused ambient shadows with a hint of the primary taupe color.
- **Borders:** 1px borders in the neutral palette are preferred for defining structural boundaries.

## Shapes
The design utilizes a **Rounded** shape language. This softens the intellectual rigor of the typography, making the interface feel approachable and organic.

- **Standard Elements:** 0.5rem (8px) border radius for buttons and small components.
- **Large Elements:** 1rem (16px) for cards and containers.
- **Extra Large:** 1.5rem (24px) for featured sections.

## Components
- **Buttons:** Primary buttons use the taupe background (#8a7360) with white text. Secondary buttons use a neutral outline.
- **Input Fields:** Use a 1px neutral border with a 0.5rem corner radius. Focus states should transition the border to the primary taupe.
- **Cards:** Subtle background fills with 1rem rounded corners. Avoid heavy drop shadows in favor of 1px soft outlines.
- **Lists:** High line-height with thin horizontal dividers to maintain a clean, organized aesthetic.
- **Chips:** Highly rounded (pill-style) with a light secondary color fill to distinguish them from actionable buttons.