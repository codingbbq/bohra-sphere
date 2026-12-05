# Bohra Sphere App Plan
This plan outlines the approach to deliver a polished Dawoodi Bohra lifestyle app combining a Hijri/Gregorian planner, miqaat storytelling, namaaz streaks, and a live tasbeeh map using a Flutter-first stack for Android and iOS.

## Product Pillars
1. **Hijri-first personal planner** – maintain a dynamic Hijri/Gregorian calendar bridge with recurring reminders and automatic waras insights.
2. **Context-aware namaaz support** – auto-detected and manual locations, personalized iqamah reminders, and morning/afternoon/evening streaks.
3. **Tasbeeh workspace** – curated daily tasbeeh playlist, counters, stats, sharing hooks, and global presence cues.
4. **Heritage storytelling** – system-wide miqaat/urus events with historical narratives and animated reveals.

## Architecture & Stack
- **Frontend**: Flutter (Material 3 + custom theming) with Riverpod for state, go_router for navigation, and Flutter Animate/Rive/Lottie for expressive storytelling; flutter_map + Mapbox/MapTiler tiles + custom shaders for live tasbeeh globe effects.
- **Backend**: NestJS (TypeScript + Fastify adapter) on Node.js with PostgreSQL & Redis/BullMQ (migrated from initial Firebase-first prototype proposal to support enterprise super-app modularity, complex relational schemas, and background queues).
- **Integrations**: Dedicated Bohra calendar dataset (Dawat-approved tables + moon-sighting overrides) synced via scheduled NestJS workers; Heritage CMS (e.g., Strapi/Sanity) exports to Firebase Storage + metadata documents; Prayer times via community-sanctioned sources (e.g., ITS/Najmi Markaz feeds) ingested by Cloud Functions with open-source fallback (AlAdhan) and manual offsets; Tasbeeh telemetry published to Firebase Realtime Database/Cloud PubSub for live map; Push via Firebase Cloud Messaging + APNs; Flutter Local Notifications for device scheduling.
- **Security & Auth**: Firebase Auth (phone/email OTP, Apple/Google sign-in) with multi-factor options; Firestore/RTDB security rules, App Check, and signed map payloads to prevent spoofed tasbeeh pulses; sensitive fields encrypted on-device before sync.

## Data Flow Highlights
1. Mobile app signs in via Firebase Auth → retrieves Firestore profile doc containing calendar, prayer, tasbeeh, theming preferences (with offline persistence enabled).
2. Scheduled Cloud Functions ingest Dawoodi Bohra Hijri tables + moon-sighting overrides + miqaat CMS content, writing normalized documents into Firestore and caching story media in Cloud Storage; clients subscribe via real-time listeners.
3. Waras Cloud Function listens to event writes, computes Hijri/Gregorian conversions, updates companion docs, and dispatches reminder schedules via Cloud Scheduler + Cloud Messaging topics.
4. Location service pushes coords to Cloud Function endpoint which resolves approved prayer feeds for that city, applies Bohra-specific 3-salat offsets, and stores results in Firestore for user + optional shared city collection; Cloud Messaging issues notifications.
5. Tasbeeh interactions write to Firestore for history/streaks and simultaneously to Realtime Database/Cloud PubSub for low-latency map pulses.
6. Cloud Functions aggregate map pulses, apply easing curves, and push animation payloads back through RTDB/WebSockets (Firebase Realtime DB streaming) to clients.

## Feature Breakdown
1. **Hijri Calendar & Waras Insights**
   - Bidirectional Hijri↔Gregorian planner with recurring reminders and system templates for miqaat/urus.
   - Event CRUD with categories (birthday, anniversary, majlis, custom) and reminder schedule (push/email/SMS).
   - Automatic waras detection: when a birthday is stored in any calendar, waras equivalents are surfaced with age, weekday, and reminder suggestions.
   - Animated heritage cards: when a miqaat/urus carries historical significance, show a full-bleed story panel with narrated text, subtle particle animations, and archival imagery (Rive/Lottie sequences).
   - UI: full-width month card with large typography, color-coded chips for event types, floating “Add Event” FAB with Hero animation.
   - UX: dual-date display (Hijri primary, Gregorian secondary), voice-note option for elders, and “Today’s Heritage” carousel.
2. **Namaaz Timings**
   - Auto-location with graceful permission fallback + manual city search (geocoder).
   - Displays Dawoodi Bohra 3-salat schedule (morning, afternoon, evening) with countdown, madhab-dependent adjustments, and configurable alternate location tab.
   - Namaaz tick logs completion per slot, drives individual streaks, and unlocks milestone animations when streaks hit key numbers.
   - UI: timeline carousel with prayer cards, sunrise/sunset gradient backgrounds, subtle vibration on tick confirmation.
   - UX: quick actions for “remind me in 10 min”, accessible high-contrast mode, multi-location drawer for travelers, and contextual duas.
3. **Tasbeeh Counter**
   - Daily tasbeeh queue with progress bars, tap/hold counter, and haptic feedback.
   - Library view for all tasbeeh sets, filters (assigned, community recommendations), and stats (total, average pace, streaks).
   - Optional sharing/export of completed counts and motivational badges, plus instant share-to-map toggle.
   - UI: tactile bead-ring visual around the counter, Rive celebration when a set completes, and streak flame indicator synced with global pulse animation.
   - UX: left-handed mode toggle, large tap targets, session summaries with encouragement copy, and quick-jump to favorite tasbeeh sets.
4. **Live Tasbeeh Map**
   - Globe/earth map powered by Mapbox vector tiles with custom shaders for heart-beat glows emanating from user locations in near-real time.
   - Animations scale with intensity: single tap emits soft pulse, streak completions trigger radiant blooms plus constellation lines connecting concurrent reciters.
   - Privacy-aware: pulses blur to city-level granularity unless user opts into precise sharing.
   - UI: pinchable globe with timeline scrubber; UX: autoplay “Around the World” reel highlighting recent tasbeeh hotspots.
4. **Theming & Personalization**
   - Theme engine powered by Flutter's ColorScheme.fromSeed + custom tokens, supporting light, dim, and high-contrast dark modes tuned for elders.
   - User-selectable accent palettes (desert rose, saffron, emerald) with preview cards for calendar, prayer, and tasbeeh screens.
   - Dynamic type scaling remembered per profile, plus optional “Calm Mode” that reduces animation intensity while retaining essential cues.

## Validation & Accessibility Strategy
1. Conduct usability tests with elders (55+) focusing on tap targets, contrast, comprehension of Hijri↔Gregorian displays, and clarity of animated miqaat stories.
2. Instrument Flutter analytics events for calendar event creation, waras reminders, namaaz ticks per slot, tasbeeh completions, and map pulse opt-ins to observe friction points.
3. Progressive rollout: Alpha (family testers) → Closed Beta (local jamaat) → Public release with translation/localization feedback loop plus remote monitoring of map pulse stability.
4. Accessibility checklist: WCAG contrast, scalable font sizes (Flutter text scale), screen-reader friendly semantics, audio narration for heritage stories, and optional reduced-motion “Calm Mode.”

## UX & Visual Direction
- Warm, elegant palette (desert rose, deep teal, gold accents) with layered gradients and geometric motifs.
- Typography pairing: display serif (e.g., "Playfair Display") for headers + rounded sans ("Nunito") for body.
- Motion: Flutter Hero transitions, implicit animations for tiles, and celebratory micro-animations (Rive/Lottie) on streak milestones.

## Roadmap
1. Wireframes → Flutter UI prototypes (Device Preview) → usability loop with community testers and heritage content review board.
2. MVP scope: calendar (waras + system miqaat feed) + single-location prayer times using Bohra data feed (3-slot) + tasbeeh counter with streaks + basic live map pulses.
3. Post-MVP: advanced streak analytics, multi-device sync, community leaderboards, widgets/complications, offline-first moon-sighting updates, heritage AR scenes, and richer map storytelling modes.

## Open Questions
- Preferred regions/localization targets (Arabic, English, Gujarati)?
- Should events sync with external calendars (Google/Apple)?
- Any compliance considerations for data storage jurisdictions?
- Source of truth for miqaat/urus narratives (official Dawat archive, ITS feeds, community historians)?
- Mapping provider preferences and acceptable data residency for live tasbeeh pulses?
