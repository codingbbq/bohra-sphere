## UI, Styling & Architecture Standards (Next.js 15 + React Native)

You are building a fresh, spacious, data-driven application across **Next.js 15 (Web)** and **React Native (Mobile)** inspired by Stripe, Linear etc professional enterprise level applications. Keep the interface low-color, airy, and effortless to scan, with zero decorative or ornamental clutter.

### 1. Styling Framework Rules (Tailwind CSS v3 + NativeWind v4)
- **Utility-First Only:** Style ALL new and refactored components exclusively using **Tailwind CSS (`tailwindcss@^3.4.17`)** on Next.js 15 and **NativeWind v4 (`nativewind@4.2.7`)** `className` utilities on React Native.
- **No Raw Styles:** Do NOT write custom `.css` stylesheets, CSS modules, or React Native `StyleSheet.create(...)` objects unless wrapping a third-party native component that does not accept `className` (use NativeWind's `cssInterop` / `remapProps` when needed).
- **Single Source of Truth (`tailwind.config.js`):** Never hardcode hex values (`bg-[#...]`), arbitrary pixel font sizes (`text-[11px]`), or arbitrary spacing (`p-[13px]`). Use only the semantic tokens and standard scale defined in `tailwind.config.js`.
- **Cross-Platform Safe Utilities (React Native):**
  - Remember React Native uses Flexbox by default (`flex-col` is default on mobile vs `flex-row` on web)—always declare `flex-row` or `flex-col` explicitly.
  - Avoid web-only utilities like CSS Grid (`grid`, `grid-cols-*`), `divide-*`, `space-y-*`, or hover-only interactions on mobile components; use explicit `flex` + `gap-*` (e.g., `gap-4`) instead.
  - Use `clsx` or `tailwind-merge` (`cn(...)`) for conditional class composition.

### 2. Visual Tone & Color Restraint
- **Zero Emojis:** Never use emojis anywhere in the UI (no emojis in headings, tabs, buttons, cards, badges, or empty states). Use uniform `20px` (`size={20}`) outline icons from **Lucide Icons** (`lucide-react` on web, `lucide-react-native` on mobile) in muted slate (`text-slate-500`).
- **Low-Color Neutral Palette (Mapped in `tailwind.config.js`):**
  - App Background Canvas: `bg-canvas` (`#F6F7F9`)
  - Card / Surface Background: `bg-surface` (`#FFFFFF`)
  - Hairline Borders: `border border-hairline` (`1px solid #E5E7EB`) — never use heavy drop shadows or colored card backgrounds.
  - Primary Text: `text-ink` (`#0F172A`)
  - Secondary / Label Text: `text-muted` (`#64748B`)
  - Primary Brand Accent (primary buttons, active tabs, and links only): `bg-brand` (`#18181B` Obsidian or `#2563EB` Cobalt) with `text-white`.
- **Status Pills Only:** Use soft, low-saturation badge fills (`bg-emerald-50 text-emerald-800` for active/confirmed, `bg-slate-100 text-slate-700` for neutral/archived) strictly for data states.

### 3. Typography System (`Inter` UI + `AlKanz` Script)
- **Primary UI & Data Font (`font-sans` → `Inter`):**
  - Use `Inter` across all English UI, navigation, labels, and data metrics (matching Stripe’s clean neo-grotesque aesthetic).
  - **Minimum Size Floor:** Never render text smaller than `text-xs` (`12px`).
  - **Screen Titles:** `text-2xl font-semibold tracking-tight text-ink` (`24px–28px`, line-height `1.2`).
  - **Section Headers:** `text-lg font-semibold tracking-tight text-ink` (`18px`).
  - **Primary Row / Card Titles:** `text-base font-medium text-ink` (`16px`).
  - **Body & Secondary Metadata:** `text-sm font-normal text-muted leading-relaxed` (`14px`).
  - **Micro Labels / Tab Bar / Badges:** `text-xs font-medium` (`12px`), with `uppercase tracking-wider` for section eyebrows.
  - **Numeric Alignment:** Always add `tabular-nums` (`fontVariant: ['tabular-nums']` on native) to all numbers, dates, IDs, counts, and financial/data metrics.
- **Lisan-ud-Dawat & Arabic Font (`font-kanz` → `AlKanz` / `Kanz-al-Marjaan`):**
  - Load `AlKanz.ttf` (or `KanzAlMarjaan.ttf`) from local `assets/fonts/` (and `public/fonts/` on Next.js).
  - **Strict Isolation:** Apply `font-kanz` *exclusively* to Lisan-ud-Dawat and Arabic script text—never use it for English UI, buttons, or numbers.
  - **Sizing & Line Height:** Always pair `font-kanz` with `text-xl` or `text-2xl` (`20px–24px` minimum), generous line-height (`leading-loose` / `1.9`), and right-to-left alignment (`dir="rtl"` / `writingDirection: 'rtl'`) so diacritics (*harakat*) never clip vertically.

### 4. Spacious Data Layout & Navigation
- **Generous Whitespace:** Screen horizontal padding must be `px-5` (`20px`). Maintain `gap-4` (`16px`) vertical spacing between cards and `p-4` or `p-5` (`16px–20px`) internal padding inside every card (`rounded-xl bg-surface border border-hairline`).
- **3-Data-Point Card Rule:** Never overcrowd list items or summary cards. Display a maximum of **3 data points** per row/card (Primary Title, Secondary Subtitle/Date, and Right-Aligned Metric or Status Pill). Move all remaining record fields into a clean slide-up bottom sheet (mobile) or drawer/detail view (web).
- **Navigation & Filtering:** Use a clean bottom tab bar on mobile (max 4 tabs, `20px` icon + `text-xs` label) and horizontal scrollable filter chips (`rounded-full px-3.5 py-1.5 text-sm`) above data lists. Every interactive touch target must meet a `44px × 44px` (`min-h-[44px] min-w-[44px]`) minimum hit area.