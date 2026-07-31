## Design Context

### Users

- **Primary audience**: Vehicle enthusiasts who actively track maintenance, refills, and vehicle history
- **Secondary audience**: Everyday drivers managing all kinds of vehicles — cars, motorcycles, tractors, lawnmowers,
  boats, etc.
- **Context**: Users open the app when something happens with their vehicle (refill, maintenance, issue) or to review
  history. They want quick logging and clear overviews, not complexity.
- **Job to be done**: "Keep my vehicles well-maintained and know exactly what's been done, when, and at what cost."

### Brand Personality

- **3 words**: Premium, warm, reliable
- **Voice**: Confident but not cold. Helpful without being patronizing. Like a knowledgeable friend who knows cars.
- **Tone**: Calm, assured, slightly elevated — like a well-kept garage, not a sterile dashboard.
- **Emotional goals**: Confidence & control ("I have everything handled"), calm clarity ("this is easy"), and moments of
  delight ("I enjoy using this").

### Aesthetic Direction

- **Visual tone**: Warm and approachable — friendly but functional, never sterile or clinical
- **References**: Notion, Todoist — warm neutrals, clear hierarchy, content-first but with personality
- **Anti-references**: Avoid cold corporate SaaS aesthetics, cluttered automotive app clichés (dark backgrounds with
  neon gauges), or overly playful/childish design
- **Theme**: Warm gold/sand palette anchors the identity — feels premium without being flashy. Both light and dark modes
  supported.
- **Typography**: Roboto — clean, readable, neutral enough to not compete with content
- **Motion**: Purposeful animations that feel smooth and natural, never gratuitous

### Design Principles

1. **Warm confidence** — The interface should feel like opening a well-organized notebook, not a spreadsheet. Use the
   gold/sand palette to maintain warmth across every surface. Premium feeling without pretension.

2. **Clarity over density** — Vehicle data can get complex (odometer readings, costs, dates, categories). Prioritize
   clear hierarchy, generous spacing, and scannable layouts. Users should find what they need without thinking.

3. **Quick in, quick out** — Most interactions are logging something fast (a refill, a note) or checking a status.
   Optimize for speed of entry and at-a-glance understanding. Minimize steps and friction.

4. **Inclusive versatility** — The app serves car enthusiasts and tractor owners alike. Design should feel universally
   welcoming — never gatekeep through overly "car culture" aesthetics. Vehicle-agnostic visual language.

5. **Delightful details** — Small moments of polish (smooth transitions, satisfying micro-interactions, thoughtful empty
   states) that reward regular use and make maintenance tracking feel good rather than like a chore.

### Accessibility

- **Target**: WCAG 2.1 AA compliance
- **Contrast**: Maintain sufficient contrast ratios across both light and dark themes
- **Keyboard**: Full keyboard navigation support
- **Screen readers**: Proper ARIA labels and semantic HTML
- **Focus states**: Visible, consistent focus indicators using the ring pattern

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
