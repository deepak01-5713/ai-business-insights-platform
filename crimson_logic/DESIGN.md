# Design System Specification: High-End Editorial Analytics

## 1. Overview & Creative North Star
This design system is built to transform raw business data into an authoritative, cinematic experience. Moving away from the generic "SaaS dashboard" aesthetic, our Creative North Star is **"The Analytical Architect."** 

The visual identity leverages the technical precision of a high-end editorial magazine combined with the depth of a premium dark-mode environment. We break the "template" look by using intentional asymmetry, overlapping surfaces, and high-contrast typography scales. The goal is to make the user feel like they are not just viewing data, but orchestrating a sophisticated business strategy.

---

## 2. Color Philosophy & Tonal Depth
The palette is rooted in deep, atmospheric greys (`#0c1322`) and a high-energy, "Industrial Red" accent. This creates a high-contrast, professional environment that demands focus.

### The "No-Line" Rule
Standard UI relies on borders to separate content; this design system forbids them. **Explicitly prohibit 1px solid borders for sectioning.** Boundaries must be defined solely through background color shifts or subtle tonal transitions.
*   **Surface Hierarchy:** Treat the UI as a series of nested physical layers. 
    *   **Base:** `surface-container-lowest` (#070e1d)
    *   **Sectioning:** `surface-container-low` (#141b2b)
    *   **Content Cards:** `surface-container` (#191f2f)
    *   **Active/Elevated:** `surface-container-high` (#232a3a)

### The "Glass & Gradient" Rule
To elevate the "Modern" requirement, floating elements (modals, dropdowns, or hovering insight cards) must use **Glassmorphism**.
*   **Token:** Use `surface` colors at 70% opacity with a `24px` backdrop-blur.
*   **Signature Textures:** For primary actions, use a linear gradient transitioning from `primary_container` (#dc2626) to `primary` (#ffb4ab) at a 135-degree angle. This adds "soul" and dimension to an otherwise flat analytical space.

---

## 3. Typography: The Editorial Voice
We use two distinct typefaces to balance analytical precision with premium character.

*   **Display & Headlines (Space Grotesk):** This is our "Analytical Edge." Its geometric construction feels engineered and modern. Use it for big numbers, section titles, and high-level insights.
*   **Body & Labels (Inter):** Our "Utility Engine." Inter provides maximum legibility for complex data sets and dense business reports.

### Hierarchy Highlights
- **display-lg (3.5rem):** Reserved for hero metrics (e.g., Total Revenue).
- **headline-sm (1.5rem):** Used for card titles to create an editorial, "newspaper" feel.
- **label-sm (0.6875rem):** Used for metadata and overlines, always in uppercase with 5% letter spacing to enhance the premium look.

---

## 4. Elevation & Depth: Tonal Layering
Depth is achieved through "stacking" rather than traditional drop shadows.

*   **The Layering Principle:** Place a `surface-container-highest` element on top of a `surface-container-low` background to create a natural "lift."
*   **Ambient Shadows:** If a floating effect is required, shadows must be ultra-diffused.
    *   *Blur:* 40px-60px.
    *   *Opacity:* 6%.
    *   *Color:* Use a tinted version of `on_surface` (#dce2f7) rather than pure black to simulate natural light.
*   **The "Ghost Border" Fallback:** If a container lacks sufficient contrast against its parent, use a Ghost Border: `outline-variant` (#5c403c) at **15% opacity**. Never use a 100% opaque border.

---

## 5. Components

### Buttons
- **Primary:** Gradient fill (`primary_container` to `primary`), `xl` roundedness (0.75rem). No border.
- **Secondary:** `surface-container-highest` fill with `primary` text.
- **Tertiary:** Ghost style. No fill, `on_surface` text, becomes `surface-variant` on hover.

### Input Fields
- **Styling:** Forgo the 4-sided box. Use a `surface-container-highest` background with a 2px bottom-accent in `outline` (#ac8884). 
- **States:** On focus, the bottom accent transitions to `primary` (#ffb4ab) with a subtle outer glow (4px blur).

### Cards & Lists
- **Rule:** Absolute prohibition of divider lines. 
- **Execution:** Separate list items using 12px of vertical white space or by alternating background shades between `surface-container-low` and `surface-container`.
- **Cards:** Use `lg` (0.5rem) roundedness. Content should be padded generously (24px+) to allow the data to breathe.

### AI Insight Chips
- **Contextual Component:** Since this is an AI tool, use selection chips that glow. A "High Priority" insight chip uses `error_container` (#93000a) with a soft 10% opacity `error` glow to signal urgency without visual clutter.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** use asymmetrical layouts. For example, a wide 8-column data visualization paired with a narrow 4-column editorial summary.
*   **Do** use `on_surface_variant` (#e6bdb8) for secondary text to maintain a sophisticated color temperature.
*   **Do** utilize "Breathing Room." If you think a section has enough padding, add 8px more.

### Don't:
*   **Don't** use standard Material Design "Floating Action Buttons." They feel too "mobile-app" for a high-end dashboard.
*   **Don't** use pure black (#000000). It kills the depth of the dark-grey environment.
*   **Don't** use high-contrast dividers. They break the flow of the "Analytical Architect" vision.

---

## 7. Spacing Scale
Stick to a strict 4px/8px grid to maintain the "Engineered" feel.
- **Compact:** 4px, 8px (Inner component spacing)
- **Moderate:** 16px, 24px (Between related elements)
- **Editorial:** 40px, 64px, 80px (Between major sections and containers)