## UI, Styling & Architecture Standards — Bohra Sphere (Next.js 15 + React Native)

You are building **Bohra Sphere** across **Next.js 15 (Web)** and **React Native (Mobile)**—a warm, welcoming, and engaging community and religious app. Keep the layout airy, spacious, and effortless to scan, while leaving room for personality, warmth, and visual delight where appropriate.

### 0. Prompt Override Priority (Read First)
- **User prompts always win.** The rules below are **sensible defaults**, not rigid locks. Whenever a prompt asks for a specific style, color, icon, emoji, shadow, card density, illustration, animation, or layout on a component, **follow the prompt without pushback** and without reverting to neutral/minimalist defaults.
- **Technical rules remain strict:** Even when overriding visual styles, keep Tailwind/NativeWind utility usage, React Native cross-platform compatibility, font loading (`Inter` & `AlKanz`), and minimum touch targets intact unless explicitly told otherwise.

### 1. Styling Framework Rules (Tailwind CSS v3 + NativeWind v4)
- **Utility-First Default:** Style ALL new and refactored components using **Tailwind CSS (`tailwindcss@^3.4.17`)** on Next.js 15 and **NativeWind v4 (`nativewind@4.2.7`)** `className` utilities on React Native.
- **No Raw Styles:** Avoid custom `.css` stylesheets, CSS modules, or React Native `StyleSheet.create(...)` objects unless wrapping a third-party native component that does not accept `className` (use NativeWind's `cssInterop` / `remapProps` when needed).
- **Theme Tokens (`tailwind.config.js`):** Prefer semantic tokens and the standard Tailwind scale defined in `tailwind.config.js`. Avoid arbitrary pixel values (`text-[11px]`, `p-[13px]`) unless explicitly requested.
- **Cross-Platform Safe Utilities (React Native):**
  - React Native uses Flexbox with `flex-col` by default (vs `flex-row` on web)—always declare `flex-row` or `flex-col` explicitly.
  - Avoid web-only utilities like CSS Grid (`grid`, `grid-cols-*`), `divide-*`, `space-y-*`, or hover-only interactions on mobile components; use explicit `flex` + `gap-*` (e.g., `gap-4`) instead.
  - Use `clsx` or `tailwind-merge` (`cn(...)`) for conditional class composition.

### 2. Visual Tone & Color Defaults
- **Warm & Approachable (Overridable):** Default to a clean, breathable base so content stands out, while welcoming warmth, soft accents, subtle cultural motifs, or playful highlights when prompted.
- **Icons & Emojis:** Default to clean `20px` (`size={20}`) outline icons from **Lucide Icons** (`lucide-react` on web, `lucide-react-native` on mobile). Emojis, filled/colored icons, and custom illustrations are **allowed whenever requested or when they genuinely enhance warmth and clarity**—just don't spam them unprompted in dense navigation chrome.
- **Default Neutral Palette (Mapped in `tailwind.config.js`):**
  - App Background Canvas: `bg-canvas` (`#F6F7F9`)
  - Card / Surface Background: `bg-surface` (`#FFFFFF`)
  - Hairline Borders: `border border-hairline` (`1px solid #E5E7EB`) — default to flat/subtle borders, or soft elevation/tinted surfaces when prompted for featured or interactive cards.
  - Primary Text: `text-ink` (`#0F172A`)
  - Secondary / Label Text: `text-muted` (`#64748B`)
  - Primary Brand Accent: `bg-brand` with `text-white` (use for primary actions, active tabs, highlights, and links).
- **Badges & Status Pills:** Use soft, low-saturation badge fills (e.g., `bg-emerald-50 text-emerald-800`, `bg-slate-100 text-slate-700`) as the default for tags, categories, and states.

### 3. Typography System (`Inter` UI + `AlKanz` Script)
- **Primary UI Font (`font-sans` → `Inter`):**
  - Use `Inter` across English UI, navigation, labels, and body text.
  - **Minimum Size Floor:** Never render text smaller than `text-xs` (`12px`).
  - **Screen Titles:** `text-2xl font-semibold tracking-tight text-ink` (`24px–28px`, line-height `1.2`).
  - **Section Headers:** `text-lg font-semibold tracking-tight text-ink` (`18px`).
  - **Primary Row / Card Titles:** `text-base font-medium text-ink` (`16px`).
  - **Body & Secondary Metadata:** `text-sm font-normal text-muted leading-relaxed` (`14px`).
  - **Micro Labels / Tab Bar / Badges:** `text-xs font-medium` (`12px`), with `uppercase tracking-wider` for section eyebrows.
  - **Numeric Alignment:** Add `tabular-nums` (`fontVariant: ['tabular-nums']` on native) to counts, timers, dates, Hijri calendar dates, and metrics where vertical alignment helps.
- **Lisan-ud-Dawat & Arabic Font (`font-kanz` → `Kanz-al-Marjaan`):**
  - Load `KanzAlMarjaan.ttf` from local `assets/fonts/` (and `public/fonts/` on Next.js).
  - **Strict Isolation:** Apply `font-kanz` *exclusively* to Lisan-ud-Dawat and Arabic script text—never use it for English UI, buttons, or numbers.
  - **Sizing & Line Height:** Always pair `font-kanz` with `text-xl` or `text-2xl` (`20px–24px` minimum), generous line-height (`leading-loose` / `1.9`), and right-to-left alignment (`dir="rtl"` / `writingDirection: 'rtl'`) so diacritics (*harakat*) never clip vertically.

### 4. Layout Spacing & Navigation Defaults
- **Generous Whitespace:** Screen horizontal padding defaults to `px-5` (`20px`). Maintain `gap-4` (`16px`) vertical spacing between cards and `p-4` or `p-5` (`16px–20px`) internal padding inside cards (`rounded-xl bg-surface border border-hairline`).
- **Card Density:** Keep standard list cards uncluttered by aiming for a clean, scannable hierarchy (e.g., Title, Subtitle/Date, and Action/Badge), pushing overflow details into a bottom sheet (mobile) or drawer/detail view (web). *Override freely when building richer hero cards, dua/reading cards, event cards, or interactive widgets.*
- **Navigation & Touch Targets:** Use a clean bottom tab bar on mobile (`20px` icon + `text-xs` label) and horizontal scrollable filter chips (`rounded-full px-3.5 py-1.5 text-sm`) where helpful. Every interactive touch target must meet a `44px × 44px` (`min-h-[44px] min-w-[44px]`) minimum hit area.