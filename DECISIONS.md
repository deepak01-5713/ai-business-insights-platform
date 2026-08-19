# Design Decisions

## 1. Why this approach?
The existing AI Business Insights Platform was configured as a high-fidelity, data-driven analytical tool. To match the **Acdyon Technologies Premium Home Page (Part 2)** requirements, we implemented **"The Analytical Architect"** design concept. This system uses a sophisticated typography structure (Space Grotesk and Inter), deep tonal layering (from `#070e1d` to `#232a3a`), linear red-to-rose gradients, and subtle ghost borders instead of solid dividing lines.

Rather than a static screenshot or a simplistic mockup for the product preview, we designed an **interactive bento-style dashboard component**. 
- It loads realistic mock metrics (revenue, profit, orders, margin, growth, trends, and AI insights) out-of-the-box, ensuring it is immediately appealing for unauthenticated users.
- If the user logs in, the component automatically detects the session, communicates with the API, and dynamically renders the user's *actual* uploaded dataset metrics (including dynamic KPIs, custom trend bar charts, and actual generated insights).
This approach proves that the platform is a functional, real-world application, raising the product demonstration value significantly.

## 2. Time Constraint Trade-off
A major trade-off made under the time constraints was using **Tailwind CSS via CDN** rather than refactoring the entire frontend layout into a modern bundler setup (e.g. Vite with Tailwind CLI or PostCSS compiles). The project's existing pages were built using static HTML files and a Tailwind CDN with customized configuration scripts. 

Refactoring to a build step would have risked breaking the existing dashboard, analysis, upload, and login views. Maintaining CDN consistency preserved 100% of the working features. With an additional week, we would migrate the entire frontend to a compiled build system (such as Vite + React or Vite + Tailwind PostCSS) to minify assets, load modules cleanly, and optimize page speeds.

## 3. AI Usage
AI tools were used for generating structural HTML layout boilerplate, customizing the Tailwind styling tokens, and crafting the IntersectionObserver scroll-reveal implementation in `index.js`. 

Every line of code produced by the AI assistant was thoroughly inspected, tested, and modified by the developer to ensure correct class mappings, responsiveness at both 390px and 1440px widths, dynamic API binding, and proper security guards (e.g. ensuring zero credentials leak).
