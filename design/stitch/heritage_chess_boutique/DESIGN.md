---
name: Heritage Chess Boutique
colors:
  surface: '#141218'
  surface-dim: '#141218'
  surface-bright: '#3b383e'
  surface-container-lowest: '#0f0d13'
  surface-container-low: '#1d1b20'
  surface-container: '#211f24'
  surface-container-high: '#2b292f'
  surface-container-highest: '#36343a'
  on-surface: '#e6e0e9'
  on-surface-variant: '#cbc4d2'
  inverse-surface: '#e6e0e9'
  inverse-on-surface: '#322f35'
  outline: '#948e9c'
  outline-variant: '#494551'
  surface-tint: '#cfbcff'
  primary: '#cfbcff'
  on-primary: '#381e72'
  primary-container: '#6750a4'
  on-primary-container: '#e0d2ff'
  inverse-primary: '#6750a4'
  secondary: '#cdc0e9'
  on-secondary: '#342b4b'
  secondary-container: '#4d4465'
  on-secondary-container: '#bfb2da'
  tertiary: '#e7c365'
  on-tertiary: '#3e2e00'
  tertiary-container: '#c9a74d'
  on-tertiary-container: '#503d00'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e9ddff'
  primary-fixed-dim: '#cfbcff'
  on-primary-fixed: '#22005d'
  on-primary-fixed-variant: '#4f378a'
  secondary-fixed: '#e9ddff'
  secondary-fixed-dim: '#cdc0e9'
  on-secondary-fixed: '#1f1635'
  on-secondary-fixed-variant: '#4b4263'
  tertiary-fixed: '#ffdf93'
  tertiary-fixed-dim: '#e7c365'
  on-tertiary-fixed: '#241a00'
  on-tertiary-fixed-variant: '#594400'
  background: '#141218'
  on-background: '#e6e0e9'
  surface-variant: '#36343a'
typography:
  display-lg:
    fontFamily: EB Garamond
    fontSize: 48px
    fontWeight: '500'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: EB Garamond
    fontSize: 32px
    fontWeight: '500'
    lineHeight: '1.2'
  headline-md:
    fontFamily: EB Garamond
    fontSize: 32px
    fontWeight: '500'
    lineHeight: '1.2'
  headline-sm:
    fontFamily: EB Garamond
    fontSize: 24px
    fontWeight: '600'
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
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-caps:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  container-max: 1280px
  gutter: 24px
  margin-desktop: 64px
  margin-mobile: 20px
  stack-xs: 8px
  stack-md: 24px
  stack-xl: 80px
---

## Brand & Style
The design system for this product is rooted in the intersection of intellectual tradition and modern luxury. It targets collectors and grandmasters who appreciate the weight of history and the precision of craftsmanship. 

The aesthetic is **Editorial Minimalism** with a **Tactile** focus. It avoids the artificiality of gradients and heavy shadows, relying instead on structural integrity, high-quality typography, and a "physical" layout inspired by high-end chess journals and boutique architecture. The interface should feel like an expensive wooden table: steady, intentional, and timeless.

## Colors
The palette is divided into two distinct environments: the **Storefront** (Dark Mode) and the **Admin Dashboard** (Light Mode).

- **Storefront:** Uses deep obsidian and charcoal tones to evoke the atmosphere of a private library. The "Brass" accent is the sole source of illumination, highlighting premium actions and brand elements.
- **Admin:** Shifts to a "Walnut and Paper" aesthetic. It is high-clarity and professional, using warm grays and deep wood browns to maintain the heritage feel while ensuring operational efficiency.

All borders must be 1px solid using the designated `border` tokens. Use `text-secondary` for metadata and inactive states to maintain a clear visual hierarchy.

## Typography
The typography system pairs the literary authority of **EB Garamond** with the technical precision of **Hanken Grotesk**.

- **Serif (EB Garamond):** Reserved for storytelling, product names, and section headers. It should be typeset with generous leading to feel "airy" and editorial.
- **Sans-Serif (Hanken Grotesk):** Used for all functional UI, price points, descriptions, and dashboard data. 
- **Labels:** Always utilize the `label-caps` token. This provides a clean, architectural break between content sections.

For the Brazilian Portuguese market, ensure that line heights accommodate diacritics (á, ç, ê) without clipping, especially in tight UI components like buttons or input fields.

## Layout & Spacing
The layout follows a **Fixed Grid** philosophy on desktop and a **Fluid** model on mobile. 

- **Grid:** A 12-column system with 24px gutters. Content should be centered with a maximum width of 1280px to prevent excessive line lengths in the typography.
- **Whitespace:** Use whitespace as a primary separator rather than lines whenever possible. High-end products require "room to breathe."
- **Breakpoints:**
  - Mobile: < 768px (1 column, 20px margins)
  - Tablet: 768px - 1024px (6 columns, 40px margins)
  - Desktop: > 1024px (12 columns, 64px margins)

## Elevation & Depth
In keeping with the sharp, editorial style, this design system rejects drop shadows. Depth is communicated through **Tonal Layering** and **Line Work**:

- **Level 0 (Background):** The base canvas.
- **Level 1 (Surface):** Used for cards or section blocks.
- **Level 2 (Surface-Alt):** Used for nested elements, such as input fields or secondary sidebar items.
- **Modals:** Instead of a heavy shadow, modals use a 1px border (`border` token) and a high-opacity backdrop blur (8px) or a solid 60% dimming of the background.

Elements do not "float"; they are "etched" or "seated" into the layout.

## Shapes
The shape language is predominantly sharp. The subtle rounding serves only to prevent the UI from feeling aggressive, maintaining a "finished" furniture-grade quality.

- **2px (Default):** Applied to buttons, input fields, and small UI elements.
- **4px (Cards):** Applied to product cards and dashboard modules.
- **8px (Modals):** Reserved for large overlays to softly distinguish them from the rigid grid behind them.

## Components
- **Buttons:** 
  - *Primary:* Solid Brass background with Dark text. 2px radius. No shadow.
  - *Secondary:* 1px border in `accent-brass` with transparent background.
- **Input Fields:** 
  - 1px border. On focus, the border changes to `accent-brass`. Use `label-caps` for field labels positioned above the input.
- **Cards:** 
  - Use `surface` color. Product cards should have zero padding for photography, with text content using `stack-md` padding below the image.
- **Chips/Status:** 
  - Use 2px radius. Success, Warning, and Danger colors should be used at 15% opacity for backgrounds with 100% opacity text to maintain legibility.
- **Specialty Component: The "Move List":** 
  - A monospaced or high-legibility list for chess notation using Hanken Grotesk Medium, alternating row colors using `surface` and `surface-alt`.
- **Photography:** 
  - All product shots should use warm, low-key lighting. Backgrounds should be natural textures (dark walnut, white marble, leather) to reinforce the heritage narrative.