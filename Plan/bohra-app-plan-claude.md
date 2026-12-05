# Dawat App - Product Requirements Document

## Executive Summary

**Dawat App** is a mobile community super-app designed for the Dawoodi Bohra community. It combines spiritual practice tracking, social connection, gamification, and habit formation into a single, culturally-centered platform. The app operates across three distinct experience zones: **Game Zone** (celebratory), **Sacred Zone** (reverent), and **Neutral Zone** (friendly).

---

## 1. Product Vision

### Mission
Deepen community bonds and spiritual practice within the Dawoodi Bohra diaspora through a thoughtfully designed mobile experience that honors tradition while embracing modern habit-building mechanics.

### Core Pillars
- **Spiritual Connection**: Daily Quranic reading, namaz timing, and Islamic reflection
- **Community Engagement**: Shared duas, ziarat pilgrimages, and collective spiritual journeys
- **Gamification**: Achievement badges, streaks, and celebratory mechanics to maintain motivation
- **Habit Formation**: Habit tracking, progress visualization, and milestone celebrations

---

## 2. Key Features

### A. Game Zone – Celebratory & Engagement-Driven

#### 2.1 Message in a Bottle · Dua Adrift
**Purpose**: Anonymous, global duas (prayers/wishes) that drift around the world and are read by other community members.

**Core Screens**:
1. **Bottles Adrift · Live Globe**
   - Real-time count of duas currently circulating (e.g., 1,284 active)
   - Animated globe with floating bottle icons drifting across oceans
   - "Your bottle is near London" tracker showing where your submitted dua has traveled
   - "Cast Your Own" CTA to compose a new dua
   - Live counter with green pulse indicator

2. **Cast a Bottle · Compose**
   - Text editor for crafting personal duas
   - Character limit guidance
   - Anonymous submission option
   - Preview of bottle styling before sending
   - Confirmation that dua will drift and be read by others

3. **Received Bottles · Reading Feed**
   - Chronological or algorithm-sorted feed of duas from other users
   - Mark as "read" or "helped me" to create engagement metrics
   - See location origin (anonymized: "Somewhere in India," "A city in the UK")
   - Option to add a private note to a dua you've read
   - Share dua to private notes/favorites

**Mechanics**:
- Each dua exists for ~30 days before "washing ashore"
- Read count visible only to the person who submitted
- Completely anonymous (no user profiles visible)
- Notifications when your bottle reaches new regions

---

#### 2.2 Ziarat Passport · Check-In Game
**Purpose**: Gamify visits to sacred Bohra ziarat (pilgrimage) sites with achievement tracking and community leaderboards.

**Core Screens**:
1. **Ziarat Map & Check-In**
   - Map showing all Bohra ziarat sites globally (with GPS)
   - Check-in button + photo upload per site
   - Real-time check-in confirmation with timestamp
   - "You are visitor #427 this month"

2. **Passport Profile**
   - Visual passport-style card showing collected stamps for each ziarat
   - Progress meter: "14 of 42 sites visited"
   - Badges earned (e.g., "3 Continents," "Winter Pilgrim")
   - Tappable map showing visited vs. unvisited sites
   - "Next pilgrimage suggestion" algorithm

3. **Leaderboard**
   - Global and regional rankings by ziarat visits
   - Monthly reset challenge ("Visit 3 new sites this month")
   - Friends comparison (opt-in)
   - Site-specific leaderboards (e.g., "Bab ul-Yaman visitors this year")

**Mechanics**:
- Geofence-based check-in (must be within 100m of verified site)
- One check-in per day per site
- Badges unlock at milestones: 5 visits, 10 visits, 1 complete region, etc.
- Monthly "challenge" resets; annual "Pilgrimage Master" badge

---

### B. Sacred Zone – Spiritual & Reflective

#### 2.3 Namaz Timing & Prayer Companion
**Purpose**: Provide personalized prayer times with dynamic backgrounds reflecting the time of day, plus weather and location-based context.

**Core Screens**:
1. **Namaz Timing Dashboard**
   - Dynamic background gradient based on prayer time:
     - **Fajr (Sunrise)**: Orange/pink gradient
     - **Dhuhr (Day)**: Bright blue sky
     - **Asr (Afternoon)**: Warm gold/amber
     - **Maghrib (Sunset)**: Deep red/purple
     - **Isha (Night)**: Dark blue with stars
   - Current time and next prayer name/time in large text
   - Weather: temperature, condition, location (e.g., "32°C, Partly Cloudy, Mumbai")
   - Hijri and Gregorian calendar display
   - Countdown timer to next prayer

2. **Prayer Times Grid**
   - All five daily prayers listed: Fajr, Dhuhr, Asr, Maghrib, Isha
   - Adhan (call to prayer) audio player per prayer
   - Optional notifications (5 min before, at prayer time)
   - "Mark as prayed" checkbox for each prayer
   - Weekly prayer completion stats

**Data Sources**:
- Aladhan API for prayer times (location-based, method 2 for Dawoodi Bohras)
- Open-Meteo API for weather (no API key required)
- Device geolocation or manual city selection
- Fallback mock data if APIs unavailable

---

#### 2.4 Quran of the Day · Habit Building
**Purpose**: Encourage daily Quranic reading with full Arabic text, translation, tafsir, and streak tracking.

**Core Screens**:
1. **Quran of the Day**
   - Daily rotating verse (changes at midnight local time)
   - Full Arabic text with diacritics (Tajweed markings optional)
   - English translation below Arabic
   - Tafsir/context section explaining the verse's meaning and significance
   - "Mark as Read" button (counts toward streak)
   - Reading time estimate (e.g., "2–3 min read")

2. **Quran Library · All Verses**
   - Searchable list of all 114 Surahs
   - Filter by: Meccan/Medinan, theme, length
   - Progress indicator: "50% completed" (by surah)
   - Checkmarks for completed surahs
   - Tap to read any surah (not just today's)
   - Bookmarks and notes (private)

3. **Quran Reading Habit Tracker**
   - **Streak Counter**: "47 days" in large, prominent text
   - **Stats Grid**:
     - Verses read total
     - Surahs completed
     - Reading time invested (hours)
   - **Calendar Heatmap**: Last 4 weeks with check marks for days read (visual similar to GitHub contributions)
   - **Milestone Badges**:
     - 7-day streak (unlocked)
     - 30-day streak (unlocked)
     - 100-day streak (locked)
     - Surah completion badges
   - **Motivational Text**: "Masha'Allah, keep it up!"

**Mechanics**:
- Daily reset at midnight
- Missing one day breaks the streak (harsh but motivating)
- Surahs can be read in any order; library progress separate from daily habit
- Weekly digest email summarizing reading activity
- Optional sharing to private circles

---

#### 2.5 Tasbeeh of the Day · Devotional Practice
**Purpose**: Guided daily dhikr (remembrance of God) with counter, progress, and completion tracking.

**Core Screens**:
1. **Tasbeeh of the Day**
   - Daily rotating tasbeeh phrase (Islamic invocation)
   - Large counter display (current count / target count)
   - Tap-to-increment button (haptic feedback)
   - Completion bar showing progress to 100 repetitions
   - Guided time (e.g., "3–5 minutes recommended")
   - Recorded completion with timestamp

2. **Tasbeeh Heat Calendar**
   - 3-month view of completion history
   - Color intensity shows consistency (darker = more complete days)
   - Current streak displayed
   - Hover/tap for details of any day

3. **Tasbeeh Library**
   - 20+ common Islamic tasbeehs with English translations
   - Tap any to set as today's, or rotate through custom selection
   - Educational section: why each tasbeeh is recited

---

### C. Neutral Zone – Community & Practical

#### 2.6 Community Events & Gatherings
**Purpose**: Social calendar for Bohra community events (weddings, majlis, congregations, meals).

**Core Screens**:
1. **Events Feed**
   - Chronological or algorithm-sorted list of upcoming community events
   - Filters: location, type (majlis, meal, celebration), distance
   - "Attending" / "Interested" RSVP buttons
   - See who else is attending (friends highlighted)
   - Event details: time, location, dress code, contact

2. **Event Creation**
   - Host a majlis, organize a group ziarat, schedule a community meal
   - Invite specific people or entire mosque chapter
   - Set RSVP limit, dietary restrictions, accessibility notes
   - Share via link or QR code

---

#### 2.7 Directory & Local Community
**Purpose**: Find mosques, scholars, halal restaurants, and community members near you.

**Features**:
- Location-filtered directory of Bohra mosques and community centers
- Scholar profiles with expertise (Quranic tafsir, Islamic law, counseling)
- Halal restaurant ratings and reviews by community
- Community member search (opt-in profiles with interests/skills)
- Business directory for Bohra-owned shops

---

## 3. Design System & Aesthetics

### Color Palette
- **Sacred Green** (#1B4D3E, #2D6A4F): Trust, tradition, spirituality
- **Dark Navy** (#0f172a): Depth, formality, night prayers
- **Warm Amber/Gold** (#F59E0B, #FBBF24): Celebration, warmth, daylight
- **Cyan/Teal** (#7CD3E0, #0E7490): Hope, connection, innovation
- **Neutral** (#E0E0E0, #F6F7F6): Clean backgrounds

### Typography
- **Headlines**: Nunito (900 weight), 20–34px, uppercase
- **Body**: System default (14–16px), standard weight
- **Micro**: 10–12px for labels, metadata

### Experience Zones
1. **Game Zone** (Dua Adrift, Ziarat Passport): Bold colors, celebratory animations, playful icons
2. **Sacred Zone** (Namaz, Quran, Tasbeeh): Calm gradients, reverent spacing, minimal distraction
3. **Neutral Zone** (Events, Directory): Clean white, friendly sans-serif, standard UI patterns

### Mobile Frame
- iPhone-style notch with status bar (signal, Wi-Fi, battery)
- Bottom navigation bar (5 tabs: Home, Dua, Quiz, Calendar, Profile)
- Rounded corners (36px radius) with 11px bezel

---

## 4. Technical Architecture

### 4.1 Platform Overview
The system adopts a shared Turborepo monorepo architecture connecting cross-platform mobile apps, web surfaces, and a high-performance modular backend.

| Surface | Technology | Scope |
| :--- | :--- | :--- |
| **Mobile App** | React Native + Expo (TypeScript) | iOS & Android. Complete feature set including mobile hardware features. |
| **Web App** | Next.js + React (TypeScript) | Responsive browser access for RSVPs, cards, profiles, and memorials. |
| **Admin Panel** | Next.js (same codebase, `/admin`) | Role-gated web dashboard for community administrators and moderation. |
| **Backend API** | NestJS (Node.js + Fastify) | High-performance modular REST API with `@nestjs/platform-fastify`. |
| **Database** | PostgreSQL + Prisma ORM | Primary relational data store with UUIDs for all user and entity records. |
| **Cache & Queue**| Redis + BullMQ | Background job processing (streaks, notifications, reminders, waras sync). |
| **Auth** | Firebase Auth (SMS OTP) + JWT | Mobile number OTP credential, mapped to internal UUID and NestJS Guards. |
| **Push & SMS** | FCM + APNs, Twilio SMS | Device notifications, Azan alerts, and SMS/WhatsApp invitation delivery. |
| **Storage & Maps**| Cloudflare R2 / AWS S3, Google Maps SDK | Secure media storage and interactive mapping for Ziarat/events. |

### 4.2 Backend Architecture (NestJS)
To support the scale, domain isolation, and maintainability of a community super-app, the backend is implemented as a modular **NestJS** application:

1. **Domain-Driven Modular Structure**:
   - `AuthModule`: Phone OTP authentication, token issuing, and identity resolution.
   - `UsersModule`: Profiles, settings, jamaat associations, and family sub-profile management.
   - `PrayerTimesModule`: Fatemi prayer calculations, Hijri/Gregorian bridge, and Urus event calendars.
   - `TasbeehModule`: Counter telemetry, tasbeeh library catalog, streak tracking, and GitHub-style heatmaps.
   - `DeedarModule`: Personal spiritual memory timeline, on-device audio note metadata, and anniversary engine.
   - `ZiaratModule`: Pilgrimage registry, GPS geofencing (200m radius check-in), and Safar Passport stamp issuance.
   - `GamificationModule`: Noor Points (NP) transactional ledger, streak freeze mechanics, levels, and weekly jamaat leagues.
   - `EventsModule`: Madlis/Darees templates, guest contact imports, and SMS/WhatsApp RSVP tracking.
   - `CardsModule`: Mubarak greeting cards library, personalized rendering, and viral acquisition tracking.
   - `QuizModule`: Daily Deeni/Duniya 5-question bank, speed scoring, Kids Mode, and leaderboards.
   - `NotificationsModule`: BullMQ queue-backed worker dispatching FCM/APNs pushes and Twilio SMS.
   - `AdminModule`: Authorized queues for Qaiyaam updates, question approvals, and content moderation.

2. **Performance & Concurrency**:
   - Built on `@nestjs/platform-fastify` for optimal JSON throughput and low-latency response times during peak prayer time checks.
   - Global validation pipes via `class-validator` and `class-transformer` ensuring strict input sanitization.

3. **Background Queues & Workers (BullMQ + Redis)**:
   - Automated midnight streak evaluations and streak-freeze deductions.
   - Azan and daily amal reminder schedule dispatches.
   - "Years Ago Today" Deedar anniversary alerts.
   - Asynchronous processing of Dua Dariya drift mechanics and location notifications.

4. **Security & Authorization**:
   - NestJS Guards enforcing role-based permissions (`Guest`, `Registered`, `CommunityVerified`, `Admin`, `SuperAdmin`).
   - Strict dual-admin approval workflows enforced for sensitive updates (e.g., Aqa Moula's Qaiyaam Sharif location).

### 4.3 Data Privacy & Integrity
- **Duas & Prayers**: Dua Dariya messages are strictly anonymous at the recipient layer; text filtered via automated content checks.
- **Deedar & Memorials**: Private by default; no public search indexing or social feeds. Audio notes stored in private isolated buckets.
- **Location Data**: Reuses a single device location permission granted for Namaz calculations; never re-prompted per feature. Check-in coordinates validated server-side without storing persistent location breadcrumbs.

---

## 5. User Flows

### First-Time Onboarding
1. Welcome screen ("Welcome to Dawat App")
2. Request geolocation permission
3. Select primary mosque/chapter (or skip)
4. Preferences: notification frequency, language (English/Urdu/Arabic)
5. Start with Dua Adrift or Namaz dashboard

### Daily Active User Loop
1. Open app → See Namaz timer for next prayer
2. Optional: Read Quran of the Day (builds habit)
3. Tap Tasbeeh counter if inclined
4. Browse duas adrift or contribute one
5. Check event calendar for upcoming gatherings
6. Log off or check community directory

### Habit Formation
- **Week 1**: Curiosity (new app, novelty)
- **Week 2–3**: Streak formation (7-day badge unlock)
- **Week 4+**: Routine (habit loops solidified, social comparison on leaderboards)

---

## 6. Success Metrics

### Engagement KPIs
- Daily Active Users (DAU) / Monthly Active Users (MAU)
- Dua submissions per day (volume of duas adrift)
- Average duas read per user per session
- Quran streak completion rate (% of users with 7+ day streak)
- Tasbeeh counter taps per day
- Namaz prayer "mark as prayed" completion rate

### Retention KPIs
- Day 7 / Day 30 retention
- Churn rate (users who stop opening app after 1 month)
- Habit completion rate (% of users who maintain prayer/Quran routine)

### Community KPIs
- Ziarat check-in count per site per month
- Event RSVP and attendance rate
- Community members found via directory

### Revenue (Future)
- Premium features (ad-free, advanced analytics)
- Mosque/organization licensing (custom directory, admin tools)
- Sponsorships (halal restaurants, travel organizers)

---

## 7. Roadmap (Phases)

### Phase 1 (MVP) – Months 1–3
- ✅ Namaz Timing with prayer times API
- ✅ Quran of the Day + library + habit tracker
- ✅ Tasbeeh counter + calendar
- ✅ Dua Adrift (local MVP, no real distribution)
- Basic user accounts (email signup)

### Phase 2 – Months 4–6
- Full Dua Adrift backend (global distribution, routing)
- Ziarat Passport with geofence check-in
- Community events calendar
- Push notifications

### Phase 3 – Months 7–9
- Directory (mosques, scholars, halal restaurants)
- Community profiles (opt-in)
- Leaderboards and social features
- Urdu/Arabic language support

### Phase 4 – Months 10–12
- Admin tools for mosque organizations
- Premium tier (advanced insights, ad removal)
- Wearable integration (Apple Watch prayer reminders)
- Social sharing integrations

---

## 8. Appendix: Wireframe Details

### Mobile Frame Specs
- **Frame Size**: 322px width (with 11px bezel) = 300px content
- **Height**: 660px (iPhone 14 Pro mockup)
- **Safe Areas**: 11px top (notch), 20px bottom (home indicator)
- **Border Radius**: 36px content, 46px frame

### Navigation Tabs (Bottom Bar)
1. **Home** (house icon) – Dashboard, latest duas, events
2. **Dua Adrift** (sailing icon) – Cast or read duas
3. **Quiz** (quiz icon) – Islamic knowledge quiz (future)
4. **Calendar** (calendar icon) – Events, prayer history, streaks
5. **Profile** (person icon) – User account, preferences, stats

---

## 9. Content & Copywriting Guidelines

### Tone
- **Respectful**: Honor Islamic tradition without preachiness
- **Encouraging**: Build positive momentum around habits
- **Inclusive**: Welcome all Bohras, regardless of observance level
- **Warm**: Community-first language ("We," "us," "together")

### Key Phrases
- "Masha'Allah" (expression of appreciation)
- "Keep it up!" (encouragement)
- "Your streak" (personal ownership)
- "Community" (not "users" or "members")

---

## 10. Stakeholder Alignment

### Target Users
- **Primary**: Dawoodi Bohra adults aged 18–50, diaspora-spread, moderate to high religiosity
- **Secondary**: Younger users (teens), families, mosque communities
- **Tertiary**: Non-Bohra Islamic community members interested in dua/Quran

### Key Stakeholders
- Bohra religious organizations (endorsement, distribution)
- Mosques (event coordination, prayer time APIs)
- Community leaders (advisory, cultural appropriateness)
- Tech team (engineering, backend infrastructure)

---

**Document Version**: 1.4 (NestJS Architecture Update)  
**Last Updated**: November 2026  
**Status**: Design phase complete, ready for engineering scoping
