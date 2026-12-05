# -*- coding: utf-8 -*-
import os
from docx import Document
from docx.shared import Pt, RGBColor, Inches, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import copy

doc = Document()

# ── Page margins ──────────────────────────────────────────────
for section in doc.sections:
    section.top_margin    = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin   = Inches(1.2)
    section.right_margin  = Inches(1.2)

# ── Theme colours ─────────────────────────────────────────────
GREEN_DARK  = RGBColor(0x1B, 0x4D, 0x3E)   # #1B4D3E
GREEN_MID   = RGBColor(0x2D, 0x6A, 0x4F)   # #2D6A4F
GREEN_LIGHT = RGBColor(0xD8, 0xF3, 0xDC)   # #D8F3DC
GOLD        = RGBColor(0xF4, 0xA2, 0x61)   # #F4A261
RED_SOFT    = RGBColor(0xE6, 0x3B, 0x3B)   # #E63B3B
GREY_TEXT   = RGBColor(0x44, 0x44, 0x44)   # #444444
GREY_LIGHT  = RGBColor(0xF5, 0xF5, 0xF5)   # #F5F5F5
WHITE       = RGBColor(0xFF, 0xFF, 0xFF)
BLACK       = RGBColor(0x00, 0x00, 0x00)

# ── Helpers ───────────────────────────────────────────────────
def set_cell_bg(cell, hex_color):
    tc   = cell._tc
    tcPr = tc.get_or_add_tcPr()
    shd  = OxmlElement('w:shd')
    shd.set(qn('w:val'),   'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'),  hex_color)
    tcPr.append(shd)

def cell_margins(cell, top=80, bottom=80, left=120, right=120):
    tc   = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for side, val in (('top',top),('bottom',bottom),('left',left),('right',right)):
        el = OxmlElement(f'w:{side}')
        el.set(qn('w:w'),    str(val))
        el.set(qn('w:type'), 'dxa')
        tcMar.append(el)
    tcPr.append(tcMar)

def remove_borders(table):
    tbl  = table._tbl
    tblPr = tbl.find(qn('w:tblPr'))
    if tblPr is None:
        tblPr = OxmlElement('w:tblPr')
        tbl.insert(0, tblPr)
    # remove existing tblBorders if any
    existing = tblPr.find(qn('w:tblBorders'))
    if existing is not None:
        tblPr.remove(existing)
    tblBorders = OxmlElement('w:tblBorders')
    for side in ('top','left','bottom','right','insideH','insideV'):
        el = OxmlElement(f'w:{side}')
        el.set(qn('w:val'),   'none')
        el.set(qn('w:sz'),    '0')
        el.set(qn('w:space'), '0')
        el.set(qn('w:color'), 'auto')
        tblBorders.append(el)
    tblPr.append(tblBorders)

def add_paragraph(text='', bold=False, size=11, color=None, align=None, space_before=0, space_after=6, italic=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after  = Pt(space_after)
    if align:
        p.alignment = align
    if text:
        run = p.add_run(text)
        run.bold   = bold
        run.italic = italic
        run.font.size = Pt(size)
        if color:
            run.font.color.rgb = color
    return p

def add_heading(text, level=1):
    if level == 1:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(18)
        p.paragraph_format.space_after  = Pt(6)
        # Green rule above
        pPr = p._p.get_or_add_pPr()
        pBdr = OxmlElement('w:pBdr')
        top  = OxmlElement('w:top')
        top.set(qn('w:val'),   'single')
        top.set(qn('w:sz'),    '12')
        top.set(qn('w:space'), '4')
        top.set(qn('w:color'), '2D6A4F')
        pBdr.append(top)
        pPr.append(pBdr)
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(16)
        run.font.color.rgb = GREEN_DARK
    elif level == 2:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after  = Pt(4)
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(13)
        run.font.color.rgb = GREEN_MID
    elif level == 3:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after  = Pt(3)
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(11)
        run.font.color.rgb = GREY_TEXT
    return p

def add_bullet(text, indent=0, bold_prefix=None):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_before = Pt(1)
    p.paragraph_format.space_after  = Pt(1)
    p.paragraph_format.left_indent  = Inches(0.3 + indent * 0.25)
    if bold_prefix:
        r = p.add_run(bold_prefix + ' ')
        r.bold = True
        r.font.size = Pt(10.5)
        r.font.color.rgb = GREEN_MID
    r2 = p.add_run(text)
    r2.font.size = Pt(10.5)
    r2.font.color.rgb = GREY_TEXT

def add_info_box(text, bg='E8F5E9', accent='2D6A4F'):
    table = doc.add_table(rows=1, cols=1)
    remove_borders(table)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    cell = table.rows[0].cells[0]
    set_cell_bg(cell, bg)
    cell_margins(cell, top=120, bottom=120, left=150, right=150)
    p = cell.paragraphs[0]
    run = p.add_run(text)
    run.font.size  = Pt(10.5)
    run.font.color.rgb = RGBColor(int(accent[0:2],16), int(accent[2:4],16), int(accent[4:6],16))
    doc.add_paragraph().paragraph_format.space_after = Pt(4)

def page_break():
    doc.add_paragraph().add_run().add_break(__import__('docx.enum.text', fromlist=['WD_BREAK']).WD_BREAK.PAGE)

# ══════════════════════════════════════════════════════════════
# COVER PAGE
# ══════════════════════════════════════════════════════════════
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(60)
p.paragraph_format.space_after  = Pt(4)
run = p.add_run('🌙')
run.font.size = Pt(48)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after  = Pt(8)
run = p.add_run('DAWAT APP')
run.bold = True
run.font.size = Pt(36)
run.font.color.rgb = GREEN_DARK

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_after = Pt(4)
run = p.add_run('Product Requirements Document')
run.font.size = Pt(18)
run.font.color.rgb = GREEN_MID

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_after = Pt(60)
run = p.add_run('The community super-app for Dawoodi Bohras')
run.font.size = Pt(13)
run.font.color.rgb = GREY_TEXT
run.italic = True

# Meta table
table = doc.add_table(rows=4, cols=2)
remove_borders(table)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
meta = [
    ('Version',   'v1.4  —  NestJS Architecture Update'),
    ('Date',      'November 2026'),
    ('Author',    'Product Team'),
    ('Status',    'DRAFT — For Review'),
]
for i, (label, value) in enumerate(meta):
    lc = table.rows[i].cells[0]
    vc = table.rows[i].cells[1]
    cell_margins(lc); cell_margins(vc)
    lp = lc.paragraphs[0]
    vp = vc.paragraphs[0]
    lp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    lr = lp.add_run(label)
    lr.bold = True; lr.font.size = Pt(11); lr.font.color.rgb = GREEN_MID
    vr = vp.add_run('   ' + value)
    vr.font.size = Pt(11); vr.font.color.rgb = GREY_TEXT

page_break()

# ══════════════════════════════════════════════════════════════
# 1  EXECUTIVE SUMMARY
# ══════════════════════════════════════════════════════════════
add_heading('1. Executive Summary')
add_paragraph(
    'Dawat App is a mobile-first, cross-platform super-app built exclusively for the global '
    'Dawoodi Bohra community. It unifies daily worship, community events, spiritual memory, '
    'and personal growth into one cohesive product — filling a gap that no existing Islamic '
    'or generic community app addresses.', size=11, color=GREY_TEXT, space_after=8)

add_paragraph(
    'The app operates across three surfaces: a mobile app (iOS and Android) for daily personal '
    'use, a web app for browser-based access to all core features, and a web-based admin panel '
    'for community administrators. Features that depend on device hardware — Azan push '
    'notifications, Qibla compass, GPS-based masjid locator, and offline mode — are exclusive '
    'to mobile.', size=11, color=GREY_TEXT, space_after=8)

add_paragraph(
    'The primary success metric is Daily Active Users as a proportion of Monthly Active Users '
    '(DAU/MAU ratio), targeting above 40% within twelve months of launch. A high DAU/MAU ratio '
    'signals that the app has become a genuine daily habit, anchored by prayer tracking, '
    'tasbeeh streaks, and the gamification system.', size=11, color=GREY_TEXT, space_after=12)

# KPI summary table
add_heading('Key Targets at 12 Months', level=2)
headers = [('Metric', 'Target')]
rows_data = [
    ('Registered users',       '50,000+'),
    ('DAU / MAU ratio',        '≥ 40%'),
    ('7-day retention',        '≥ 55%'),
    ('Mubarak cards sent',     '100,000+ / month'),
    ('Events hosted via app',  '5,000+ / month'),
]
all_rows = headers + rows_data
table = doc.add_table(rows=len(all_rows), cols=2)
table.alignment = WD_TABLE_ALIGNMENT.LEFT
tbl = table._tbl
tblPr = tbl.find(qn('w:tblPr'))
if tblPr is None:
    tblPr = OxmlElement('w:tblPr'); tbl.insert(0, tblPr)
tblW = OxmlElement('w:tblW')
tblW.set(qn('w:w'), '7200'); tblW.set(qn('w:type'), 'dxa')
tblPr.append(tblW)
for i, (col1, col2) in enumerate(all_rows):
    row = table.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, [col1, col2])):
        cell_margins(cell)
        if i == 0:
            set_cell_bg(cell, '1B4D3E')
            r = cell.paragraphs[0].add_run(text)
            r.bold = True; r.font.size = Pt(10.5); r.font.color.rgb = WHITE
        else:
            set_cell_bg(cell, 'F5F5F5' if i % 2 == 0 else 'FFFFFF')
            r = cell.paragraphs[0].add_run(text)
            r.font.size = Pt(10.5); r.font.color.rgb = GREY_TEXT
            if j == 0: r.bold = True
doc.add_paragraph().paragraph_format.space_after = Pt(8)

page_break()

# ══════════════════════════════════════════════════════════════
# 2  PRODUCT VISION
# ══════════════════════════════════════════════════════════════
add_heading('2. Product Vision & North Star')
add_paragraph(
    'North Star Statement:', bold=True, size=11, color=GREEN_DARK, space_after=2)
add_info_box(
    '"The single super-app that every Dawoodi Bohra uses daily — for worship, memory, '
    'community, and growth. The only app that truly understands our calendar, our rituals, '
    'and our community."', bg='D8F3DC', accent='1B4D3E')

add_heading('What Makes This Different', level=2)
add_paragraph('Existing Islamic apps (Muslim Pro, Athan, etc.) are built for a generic Muslim audience. They do not know the Dawoodi Bohra calendar, Fatemi prayer calculations, Bohra duas in Lisan al-Dawat, or the concept of Deedar. Dawat App is built entirely from this community\'s lived experience.', size=11, color=GREY_TEXT, space_after=8)

for item in [
    ('Bohra-specific prayer timings', 'Fatemi calculation, not generic Hanafi or Shafi\'i tables.'),
    ('Bohra calendar pre-loaded',     'Urus dates, Ashara Mubaraka, Milad dates — all built in.'),
    ('Lisan al-Dawat support',        'UI, duas, and greetings available in the community\'s own language.'),
    ('Marhum Memorial Pages',         'A sacred digital space for deceased loved ones. Nothing like this exists anywhere.'),
    ('Madlis/Darees Event System',    'Community-specific event type with SMS/WhatsApp invitations and RSVP.'),
    ('Moula Deedar Log',              'A personal record of every Deedar of Aqa Moula TUS — a uniquely Bohra concept.'),
]:
    add_bullet(item[1], bold_prefix=item[0])

add_paragraph('', space_after=8)
page_break()

# ══════════════════════════════════════════════════════════════
# 3  TARGET AUDIENCE
# ══════════════════════════════════════════════════════════════
add_heading('3. Target Audience')
add_paragraph('The app serves the global Dawoodi Bohra community, estimated at 1–1.2 million people spread across India, Africa (Tanzania, Kenya, Madagascar), North America, the United Kingdom, and the Gulf states. All age groups are in scope.', size=11, color=GREY_TEXT, space_after=8)

table = doc.add_table(rows=4, cols=3)
table.alignment = WD_TABLE_ALIGNMENT.LEFT
tbl = table._tbl
tblPr2 = tbl.find(qn('w:tblPr')) or OxmlElement('w:tblPr')
tblW2 = OxmlElement('w:tblW'); tblW2.set(qn('w:w'),'8640'); tblW2.set(qn('w:type'),'dxa')
tblPr2.append(tblW2)
seg_data = [
    ('Segment',         'Profile',                                      'Primary Hook'),
    ('Youth (13–25)',   'Students, digital natives, social-first',      'Quiz, Touched Grass, Gamification, Cards'),
    ('Adults (26–55)', 'Working professionals, family-oriented',        'Events/Madlis, Prayer tracking, Ziarat'),
    ('Elders (55+)',   'Devout, community-led, lower tech familiarity', 'Tasbeeh, Deedar Log, Qaiyaam Sharif'),
]
for i, row_data in enumerate(seg_data):
    row = table.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, row_data)):
        cell_margins(cell)
        if i == 0:
            set_cell_bg(cell, '2D6A4F')
            r = cell.paragraphs[0].add_run(text)
            r.bold = True; r.font.size = Pt(10); r.font.color.rgb = WHITE
        else:
            set_cell_bg(cell, 'F5F5F5' if i % 2 == 0 else 'FFFFFF')
            r = cell.paragraphs[0].add_run(text)
            r.font.size = Pt(10); r.font.color.rgb = GREY_TEXT
            if j == 0: r.bold = True
doc.add_paragraph().paragraph_format.space_after = Pt(8)
page_break()

# ══════════════════════════════════════════════════════════════
# 4  USER IDENTITY & AUTHENTICATION
# ══════════════════════════════════════════════════════════════
add_heading('4. User Identity & The Golden Thread')

add_heading('4.1  Primary Identifier: Mobile Number', level=2)
add_paragraph('The mobile number (stored with international country code) is the login credential for every user. This design mirrors the WhatsApp model, which is already deeply familiar to the Bohra community globally. No username or email is required to get started.', size=11, color=GREY_TEXT, space_after=8)

add_info_box(
    'CRITICAL ARCHITECTURE DECISION: The mobile number is the authentication method only. '
    'Every user receives a permanent internal UUID at account creation. All data, streaks, '
    'NP, and history are linked to the UUID — not the phone number. If a user changes their '
    'number, the UUID remains unchanged and all data is preserved.',
    bg='FFF8E1', accent='8A5A00')

add_heading('4.2  Why Mobile Number?', level=2)
for item in [
    'Universal within the community — every Bohra has a mobile number.',
    'Powers the Events system — RSVP via SMS link before app download. When the user later signs in with the same number, their RSVP history is already waiting.',
    'Internationally unique with country code prefix (+91 India, +1 USA, +44 UK, +971 UAE etc.).',
    'OTP authentication requires no password management.',
    'Biometric re-auth (Face ID / fingerprint) on mobile for returning users.',
]:
    add_bullet(item)
doc.add_paragraph().paragraph_format.space_after = Pt(6)

add_heading('4.3  The Golden Thread — Data Across Modules', level=2)
add_paragraph('One UUID traces a user\'s activity seamlessly across every module. The table below shows what data is captured per feature and how it contributes to the unified profile.', size=11, color=GREY_TEXT, space_after=8)

thread_data = [
    ('Module',              'Data Stored Against UUID',                          'Cross-Module Benefit'),
    ('Namaz',               'Prayer log, streak, weekly completion %',           'Feeds prayer NP & streak badge'),
    ('Tasbeeh',             'Count per tasbeeh, all-time total, heatmap data',   'Feeds tasbeeh streak & Noor Points'),
    ('Events / Madlis',     'Events hosted, RSVPs sent & received, attendance',  'Pre-fills guest lists; RSVP survives before app install'),
    ('Ziarat',              'Check-in history, Safar Passport stamps, photos',   'Feeds explorer NP & city badge collections'),
    ('Quiz',                'Score history, quiz streak, league position',        'Feeds weekly league ranking'),
    ('Deedar Log',          'All Deedar entries, photos, notes',                 'Milestone badges at 1st, 5th, 10th, 25th, 50th'),
    ('Gamification',        'Total Noor Points, level, all badges, league tier', 'Displayed on profile; drives league competition'),
    ('Mubarak Cards',       'Cards sent & received, open receipts',              'Acquisition channel; feeds card ambassador badge'),
    ('Marhum Memorials',    'Pages created, duas left, pages visited',           'Fully private to UUID; sharable via secure link'),
    ('Touched Grass',       'Challenges completed & submitted, badges',          'Feeds challenge NP & streak'),
    ('Account / Profile',   'Name, location permission grant, optional city and jamaat, per-profile date of birth', 'Powers personalisation, Kids Mode, and the Quiz jamaat leaderboard across modules'),
]
table = doc.add_table(rows=len(thread_data), cols=3)
table.alignment = WD_TABLE_ALIGNMENT.LEFT
tbl3 = table._tbl
tblPr3 = tbl3.find(qn('w:tblPr')) or OxmlElement('w:tblPr')
tblW3 = OxmlElement('w:tblW'); tblW3.set(qn('w:w'),'8640'); tblW3.set(qn('w:type'),'dxa')
tblPr3.append(tblW3)
for i, row_data in enumerate(thread_data):
    row = table.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, row_data)):
        cell_margins(cell, top=60, bottom=60, left=100, right=100)
        if i == 0:
            set_cell_bg(cell, '1B4D3E')
            r = cell.paragraphs[0].add_run(text)
            r.bold = True; r.font.size = Pt(9.5); r.font.color.rgb = WHITE
        else:
            set_cell_bg(cell, 'F0FAF4' if i % 2 == 0 else 'FFFFFF')
            r = cell.paragraphs[0].add_run(text)
            r.font.size = Pt(9.5); r.font.color.rgb = GREY_TEXT
            if j == 0: r.bold = True
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('4.4  User States', level=2)
states = [
    ('Guest (No Login)',        'GREEN_SOFT',  '2D6A4F',
     ['View Namaz times and Bohra calendar', 'Use Tasbeeh counter (no history saved)',
      'Browse Dua library', 'View Ziarat map and Urus details',
      'Open a received Mubarak card link', 'RSVP to a Madlis via SMS link (phone number captured)']),
    ('Registered (OTP Verified)', 'BLUE_SOFT', '1A3A8F',
     ['Everything above, plus full streak and heatmap tracking',
      'Noor Points, levels, leagues, and badges',
      'Deedar Log, Safar Passport, Marhum memorial pages',
      'Host and manage Madlis / Darees events',
      'Send and receive Mubarak greeting cards',
      'Family sub-profiles (up to 5 members)']),
    ('Community Verified (Phase 2)', 'AMBER_SOFT', '7A4F00',
     ['Everything above, plus verified Bohra badge on profile',
      'Submit quiz questions for admin review',
      'Submit new ziarat locations to the map',
      'Suggest updates or report incorrect entries on the Qaiyaam Sharif Noor Trail (admin-approved)',
      'Community moderation privileges']),
]
bg_map = {'GREEN_SOFT':'E8F5E9','BLUE_SOFT':'E8EDFF','AMBER_SOFT':'FFF3E0'}
for state_name, bg_key, text_hex, perks in states:
    add_heading(state_name, level=3)
    for p in perks:
        add_bullet(p)
doc.add_paragraph().paragraph_format.space_after = Pt(6)

add_heading('4.5  Family Profiles', level=2)
add_paragraph('One account (one mobile number) supports up to five family sub-profiles. Each sub-profile maintains independent prayer logs, tasbeeh history, Noor Points, quiz scores, and Deedar log. Child profiles (under 13) activate Kids Mode — simplified UI, larger text, age-appropriate quiz content, and parental visibility controls.', size=11, color=GREY_TEXT, space_after=8)
page_break()

# ══════════════════════════════════════════════════════════════
# 5  FEATURE SPECIFICATIONS
# ══════════════════════════════════════════════════════════════
add_heading('5. Feature Specifications')
add_paragraph('Features are prioritised across three release phases. P0 = MVP (Months 1–4), P1 = Phase 2 (Months 5–9), P2 = Phase 3 (Months 10–18).', size=11, color=GREY_TEXT, space_after=10)

features = [
    # (name, priority, mobile_only_extras, description, pm_notes, key_actions)
    (
        '5.1  Namaz Times & Islamic Calendar', 'P0 — MVP',
        'Home screen widget, Azan push notification (mobile only)',
        'Location-aware Fatemi-calculated Namaz times. Dual calendar display: Hijri Fatemi and Gregorian. Bohra event calendar pre-loaded with Urus dates, Ashara Mubaraka, and Milad dates. A "Today at a Glance" card surfaces the next prayer, today\'s Bohra date, and the nearest upcoming community event.',
        'The Bohra-specific calendar data is the defensible moat. Generic apps cannot replicate this without deep community knowledge. Accuracy must be reviewed by a religious authority before launch.',
        ['Location permission requested on first open (with fallback to manual city selection)',
         'Notification settings: Azan sound, vibrate, or silent, per prayer',
         'Prayer log: user marks each prayer as completed',
         'Calendar view: monthly, with Bohra events highlighted']
    ),
    (
        '5.2  Tasbeeh Counter, Library & Activity Heatmap', 'P0 — MVP',
        'Haptic feedback, ambient click sound, offline sync (mobile only)',
        'A personal tasbeeh library, not just a single counter. A browsable repository holds every tasbeeh with its transliteration, meaning, occasion guidance (daily, Muharram, Ramadan, Friday, general), a recommended count, and an estimated completion time. Admin curates one "Tasbeeh of the Day" shown editorially each day (e.g., Ya Hussain x100 on Muharram); the user\'s own "current tasbeeh" -- whatever they have actively chosen -- drives the counter screen and the home screen progress card, defaulting back to the Tasbeeh of the Day each new day unless pinned. Progress is tracked per tasbeeh per day, so switching between them mid-session never loses a partial count. A haptic-feedback counter drives each tap. A GitHub-style heatmap shows daily activity over the past year. Streak logic: miss a day and the streak resets unless a Streak Freeze is used. Guest users can use the counter but see no history.',
        'The heatmap streak is the single highest-retention feature in the app -- make it visually beautiful and the library rich enough that people always find something to recite. Tasbeeh meanings and occasion guidance are religious content and fall under the same authorised-review requirement as prayer times and dua text (see Risk Register). Keep the counter theme separate from tasbeeh content selection: Minimal ships in Phase 1 as the default visual treatment, following the same principle as the mascot -- simple in Phase 1, richer in Phase 2. The animated themes (Prayer Bead Ring, Heartbeat Pulse, Noor Glow, Image Reveal) are a Phase 2 addition; admins can suggest a default theme per tasbeeh entry (e.g., Heartbeat Pulse for Ya Hussain during Muharram, which calls for a more solemn treatment than the Game Zone\'s usual playful tone), but the user\'s own choice always overrides the suggestion. Daily tasbeeh goal, streak credit, and Noor Points are tied to whichever tasbeeh is current that day, not to one fixed counter. Offline counter works without internet and syncs automatically on reconnect.',
        ['Tasbeeh Library: browsable repository of every tasbeeh with transliteration, meaning, occasion tags (daily, Muharram, Ramadan, Friday, general), recommended count, and estimated completion time (count × admin-set average seconds per repetition)',
         'Tasbeeh of the Day: one admin-curated entry set via CMS, surfaced editorially each day',
         'Current tasbeeh: the user\'s own active selection drives the counter screen and the home screen progress card; resets to Tasbeeh of the Day each new day unless the user pins a personal default',
         'Per-tasbeeh, per-day progress tracking: switching tasbeeh mid-session does not lose progress on the one left behind',
         'Daily tasbeeh goal, streak credit, and Noor Points apply to whichever tasbeeh is current that day',
         'Custom tasbeeh: user sets name and target count',
         'Heatmap visible on user profile (can be set to private)',
         'Milestone push at 100, 500, 1,000, 10,000 total counts',
         'Special tasbeeh unlocked during Muharram and Ramadan',
         'Minimal counter theme (number + thin progress bar) ships in Phase 1 as the default visual treatment']
    ),
    (
        '5.3  Moula Deedar Log', 'P0 — MVP',
        'Camera capture, voice-to-text entry, offline photo and audio storage (mobile)',
        'A private, personal timeline of every Deedar of Aqa Moula TUS. Each entry captures '
        'date, location, occasion (auto-suggested from the Bohra calendar), a personal note, '
        'and an optional photo. The note field supports both typed and voice input -- the user '
        'can tap a microphone icon, speak their memory aloud, and the transcription appears '
        'live on screen for review and light editing before saving. Milestone badges awarded '
        'at the 1st, 5th, 10th, 25th, and 50th logged Deedar. A "Years Ago Today" memory '
        'prompt surfaces on Deedar anniversaries.',
        'Treat this screen with reverence at every level -- including the voice UI. The '
        'recording state should use a calm, minimal pulse animation on the microphone icon; '
        'no bright colours, no game-zone elements. Voice input is the primary differentiator '
        'for this feature: a person walking out of Deedar is emotionally moved and should '
        'be able to speak their memory immediately without hunting for a keyboard. The richer '
        'the entry captured in that moment, the more meaningful the log becomes over years. '
        'Optionally save the raw audio alongside the transcription so the user can replay '
        'their own voice years later -- this is a powerful emotional keepsake. No social feed, '
        'no likes. It is a private spiritual journal. Optionally shareable with family members '
        'on the same account.',
        ['Occasion auto-fill from Bohra event calendar',
         'Voice input: tap mic to start, live waveform while listening, tap again or pause '
         'to stop. Transcription streams to screen in real time.',
         'Voice language support: English, Urdu, Arabic, Hindi (per device language setting). '
         'Lisan al-Dawat is not supported by any speech engine -- clarify this expectation in '
         'the UI with placeholder text: "Speak in English, Urdu, or Arabic".',
         'On-device transcription only: use iOS SFSpeechRecognizer (on-device mode, iOS 17+) '
         'and Android ML Kit Speech Recognition. No audio is sent to external servers. '
         'Privacy is non-negotiable for personal spiritual content.',
         'Optional audio save: after transcription, offer "Save voice note too?" toggle. '
         'If accepted, the raw audio file is stored to the user\'s private S3/R2 bucket '
         'alongside the text. Audio is never shared, indexed, or accessible outside the app.',
         'Fallback gracefully: if speech recognition is unavailable (permissions denied, '
         'device too old), the mic icon is hidden and the field is text-only. No error -- '
         'just silent fallback.',
         '"Years Ago Today" notification on anniversary dates with a prompt to add a new entry',
         'Export as a beautiful PDF keepsake with all entries, photos, and dates (Phase 3)']
    ),
    (
        '5.4  Qaiyaam Sharif of Aqa Moula', 'P0 — MVP',
        'Push notification when Qaiyaam comes to user\'s city (mobile)',
        'A live-updated card on the home screen displaying Aqa Moula\'s current city and upcoming program schedule, with a chronological history — the "Noor Trail" — of up to the 30 most recent locations, or the full record if fewer entries exist. The current location is visually distinguished from past entries. Data is maintained exclusively by authorised admin users. Users receive a push notification when the Qaiyaam is announced for their registered city.',
        'Define the authorised data source clearly before launch. Incorrect information about Aqa Moula\'s location is a serious trust failure. Only designated admins (not general community admins) should have write access to this field. The history trail ships read-only in Phase 1; community "suggest an update" and "report incorrect entry" actions are a Phase 2 addition gated behind Community Verified status, and must never bypass the two-admin approval already required for this data.',
        ['Admin-only write access to Qaiyaam data',
         'City-matched push notification',
         'Upcoming program list view',
         'Noor Trail: chronological history of the last 30 locations (or full history if fewer), with the current location shown distinctly from past entries',
         '"Suggest an update" and "Report incorrect entry" actions (Phase 2, Community Verified users): submissions route to the same two-admin review queue as all other Qaiyaam Sharif updates and never publish directly']
    ),
    (
        '5.5  Ziarat Explorer, Check-ins & Safar Passport', 'P1 — Phase 2',
        'GPS check-in, Google Maps integration, offline map (mobile)',
        'An interactive world map of Bohra ziarat locations. Today\'s Urus date is surfaced prominently. Users check in at a ziarat to earn a unique stamp in their Safar Passport — a digital travel document that fills with collectible stamps. Personal ziarat timeline with photos. Community photo feed at each location (moderated). Upcoming Urus notifications for previously visited places.',
        'Frame this as a "Safar Passport" rather than a badge list — it creates a tangible, collectible artefact. On-the-Urus-date check-ins earn a 2x Noor Point multiplier. International check-ins earn 75 NP vs 40 NP for domestic.',
        ['GPS check-in with 200-metre radius validation',
         '"Urus today" banner on relevant ziarat pages',
         'City badge: complete all ziarat in one city',
         'Community photo feed per location (admin-moderated)',
         'Safar Passport shareable as image card to WhatsApp']
    ),
    (
        '5.6  Marhum Memorial Pages', 'P1 — Phase 2',
        'Photo upload, location pin (mobile)',
        'Users create a dedicated memorial page for a deceased loved one. Fields include full name, date of birth, date of passing, resting place (pinned on map), life story, and a photo gallery. The page is accessible only via a unique private link — it is never publicly indexed or searchable. Visitors can leave duas, written notes, and virtual flowers. The creator moderates all visitor contributions. An annual reminder is sent on the date of passing: "Share a dua for [Name] today." Users can dedicate their daily tasbeeh to a Marhum from the tasbeeh screen.',
        'This is the single most differentiated feature in the app. Nothing like it exists for the Bohra community. Privacy must be absolute — no SEO indexing, no public listing, no way to discover a page without the direct link. Consider optional password protection as an additional layer.',
        ['Private link generation with no public indexing',
         'Visitor dua wall: text, audio voice note, virtual flower',
         'Creator moderation: approve or remove contributions',
         'Annual date-of-passing reminder notification',
         '"Dedicate today\'s tasbeeh to [Marhum]" shortcut from tasbeeh screen',
         'Family album: multiple family members contribute photos over time']
    ),
    (
        '5.7  Madlis & Darees Event System', 'P1 — Phase 2',
        'Contact import from phone, GPS directions (mobile)',
        'Hosts create a Madlis or Darees event with: event type, occasion name, date and time, location (address and Google Maps pin), dinner details (yes/no, time), dress code, and a free-text note. The host selects a pre-designed Bohra occasion invitation template and adds a guest list by phone number. The system sends personalised SMS and/or WhatsApp messages with a unique RSVP link per guest. Guests open a beautiful web-rendered invitation card and respond with "Haazir" (attending) or "Maadhur" (unable to attend, with optional family headcount). The host dashboard shows real-time RSVP counts, guest status, and total dinner headcount. An automated reminder is sent to confirmed guests the day before.',
        'This is the primary monetisation opportunity. A small per-event credit bundle (e.g., INR 49 for 50 guests) is natural and fair — hosts are already spending on the Madlis itself. Launch with SMS only; add WhatsApp in Phase 2 after obtaining Meta Business API approval (which can take several weeks).',
        ['Event templates: Madlis, Darees, Urus, Milad, General gathering',
         'Guest list: manual entry, or import from phone contacts (mobile)',
         'Delivery channels: SMS (Phase 1), WhatsApp Business API (Phase 2)',
         'RSVP page works in browser without app install',
         'Haazir response includes optional "bringing X family members" field',
         'Host tools: nudge non-responders, export guest list, send post-event thank-you',
         'In-app users: add event to in-app calendar, receive day-of push reminder',
         'Non-app users: receive .ics calendar file link for native calendar']
    ),
    (
        '5.8  Mubarak Greeting Cards', 'P1 — Phase 2',
        'Camera photo personalisation (mobile)',
        'A library of beautiful Bohra-occasion greeting cards. Occasion categories include Eid, Urs Mubarak, Waras Mubarak, Milad, Misaaq anniversary, and Birthday. Users personalise a card with the recipient\'s name, a personal message, and optionally a photo. The card is sent as a link via SMS or WhatsApp. Recipients — with or without the app — see a full animated card in their browser. A "Made with Dawat App" prompt encourages non-users to download. Senders receive a read receipt.',
        'This is the primary user acquisition channel. Every card sent to a non-user is a free install prompt. Invest disproportionately in card design quality and animation. Lisan al-Dawat text option must be available on all cards from day one.',
        ['Template library with Bohra-specific occasions',
         'Lisan al-Dawat text option on all cards',
         'Scheduled sending: prepare now, deliver on the occasion date',
         'Read receipt when recipient opens the card',
         'Bohra calendar auto-suggests upcoming occasions',
         '"Made with Dawat App" prompt for non-app recipients']
    ),
    (
        '5.9  Deeni & Duniya Quiz', 'P1 — Phase 2',
        None,
        'A daily quiz with Deeni (religious knowledge) and Duniya (general knowledge) question categories. The Bohra-specific question bank covers Bohra history, fiqh, Quranic knowledge, Lisan al-Dawat, and community culture. Users compete on a weekly jamaat-level leaderboard. Special themed quizzes activate during Muharram, Ramadan, and Eid. Speed bonuses reward fast correct answers. Kids Mode offers simplified questions for younger users.',
        'Every quiz result includes a brief explanation of the correct answer — every quiz round is also a learning moment. A "Submit a question" feature lets verified users contribute questions subject to admin approval.',
        ['Daily quiz: 5 questions, refreshes at Fajr time',
         'Speed bonus: +5 NP for answers within 5 seconds',
         'Themed quiz editions: Ashara, Ramadan, Milad',
         'Leaderboard: weekly, resets every Sunday, grouped by jamaat (sourced from My Account, 5.15); users without a jamaat set see a global leaderboard',
         'Kids Mode: simplified language, visual answer choices',
         'Question submission: verified users, admin approval required']
    ),
    (
        '5.10  Touched Grass — Community Challenges', 'P1 — Phase 2',
        None,
        'Weekly challenges that push users out of their comfort zone — spanning religious amals, social acts, and personal growth. The community can submit challenge ideas; the highest-voted submissions are published by admin. Each challenge carries a unique badge. Seasonal campaigns align with the Bohra calendar: a Ramadan 30-day challenge, an Ashara reflection challenge, and an Eid sprint. A daily religious quote is paired with the active challenge as a motivational prompt.',
        'Challenges should span three types — deeni (read Surah Yasin every day this week), social (volunteer at a community event), and personal (learn a new skill). This keeps the feature relevant to youth without alienating elders. A friendly community leaderboard is fine; avoid making it aggressively competitive.',
        ['Challenges sourced from: admin-curated + community-submitted + voted',
         'Difficulty tiers: beginner, intermediate, advanced (affects NP reward)',
         'Seasonal campaigns: Ramadan, Ashara, Eid with exclusive badges',
         'Daily motivational quote paired with current challenge',
         'Badge displayed permanently on user profile after completion']
    ),
    (
        '5.11  Dua Dariya — Bottle Messages', 'P2 — Phase 3',
        'Location-based bottle animation (mobile)',
        'Users compose anonymous duas or good wishes, "seal" them in a virtual bottle, and release them into the community. Any user can find and open a floating bottle. A push notification informs the original sender: "Your dua has been opened in London." Content is limited strictly to duas, Quranic verses, and positive wishes — enforced by an AI content filter with human moderation backup. Users are limited to two bottles per day to prevent abuse. The sender\'s identity is anonymous to recipients but is traceable by the moderation team in case of misuse.',
        'Ship this feature only after a robust content moderation system is in place. Anonymous messaging in a religious context carries high reputational risk if misused. The "traveled around the world" notification is the hook that makes this feature delightful — preserve it.',
        ['AI content filter: rejects non-dua content before submission',
         'Human moderation escalation for flagged content',
         'Daily send limit: 2 bottles per user',
         'Travel notification: city names of users who opened the bottle',
         'Report button on every opened bottle']
    ),
    (
        '5.12  Bohra Business Directory', 'P2 — Phase 3',
        None,
        'A curated directory of Bohra-owned businesses. Each listing includes a digital business card with contact details, category, location, website, and a short description. The directory is searchable by city and category. Listings are user-submitted and verified by admin. A shareable business card link can be sent via WhatsApp.',
        'Reframe from "business card sharing" to a community business directory — the "support Bohra businesses" angle is stronger and taps into genuine community behaviour. Think Yelp for the Bohra community. Verification prevents fake listings.',
        ['Categories: Food, Services, Real Estate, Education, Health, Retail',
         'Verification badge after admin approval',
         'Shareable business card link for WhatsApp',
         'User reviews and ratings (Phase 3+)']
    ),
    (
        '5.13  Amal Checklist', 'P2 — Phase 3',
        None,
        'A daily checklist of religious amals (deeds) and personal tasks. Pre-populated with common daily amals such as morning dua, Surah Yasin recitation, and evening dhikr. Users add their own custom items. Simple checkbox UX. Weekly completion summary shown in the spiritual dashboard.',
        'Do not position this as a generic to-do app — that competes with Todoist and Notion and loses. Position it specifically as a daily amal tracker. The pre-populated Bohra-specific amals are what make it unique.',
        ['Pre-populated amal list editable by admin',
         'Custom item addition',
         'Weekly completion percentage shown in dashboard',
         'Completed amals feed a small daily Noor Points bonus']
    ),
    (
        '5.14  Professional Profile Card', 'P1 — Phase 2',
        'QR code display and vCard save (mobile)',
        'Every user can create a personal professional profile that functions as a smart digital business card they control and share manually. The profile includes: full name (from account), professional headline, job title, employer or business name, years of experience, city, a short bio, up to 8 skill tags, and optional contact links (website, email, WhatsApp). A "Verified Bohra Member" badge is shown on the profile and is drawn from the user\'s verified account status. The profile is reachable via a permanent personal URL (dawatapp.com/@username) that renders cleanly in any browser -- no app required for the recipient. The page is private by default: it is never publicly listed, indexed by search engines, or discoverable within the app. The user decides who sees it by choosing when and to whom they share the link. Non-app recipients who open the link see the full profile and a soft, non-intrusive prompt to download the app.',
        'Keep this intentionally simple -- it is a digital business card, not a professional network. There is no directory, no follow or connect mechanism, no feed, and no social graph. The value proposition is: one link or QR code that replaces exchanging phone numbers awkwardly at events. The "Verified Bohra" badge is meaningful precisely because it is verified through the app -- it is a trust signal within the community that a printed business card cannot offer. This is a separate, optional, shareable card -- not to be confused with the private My Account hub (5.15), which is never shared and always private.',
        ['Profile fields: headline, profession, employer, experience (years), city, bio, skills (up to 8), website, email, WhatsApp link',
         'Personal URL: dawatapp.com/@username -- static, permanent, renders in browser without app',
         'Profile is private by default: no public listing, no search engine indexing, no in-app discovery',
         'QR code: auto-generated; downloadable as image or A4/Instagram-ready poster',
         'Share options: copy link, WhatsApp, SMS, QR image download, vCard (.vcf) save to contacts',
         '"Verified Bohra Member" badge derived from account verification status',
         'Non-app recipients see a "Made with Dawat App" prompt -- soft, non-intrusive install hook',
         'Profile completion progress bar with Noor Points milestone rewards (+10 NP per section, +50 NP at 100%)']
    ),
    (
        '5.15  My Account', 'P0 — MVP',
        'Biometric/PIN lock toggle for app re-entry (mobile only)',
        'The private account hub for every user -- distinct from the shareable Professional Profile Card (5.14). Shows identity (name, avatar, masked phone number, member since date), the gamification stats already promised elsewhere in this document (level, Noor Points, streak badges, league tier, the tasbeeh heatmap with its own privacy toggle), and quick links into Safar Passport, Deedar Log, Marhum Memorials, and Mubarak Cards history. Also where family sub-profiles are managed and switched between. Name is collected once, briefly, right after OTP verification -- not as part of a longer signup form. Every other field (location, city, jamaat, date of birth) is collected contextually, at the point a feature actually needs it, with the location permission granted here reused across every location-dependent feature rather than re-prompted per screen.',
        'This screen has been implicitly assumed by half the features in this document -- the tasbeeh heatmap, badges, and league tier all say "shown on profile" without anywhere defining what that screen actually is. Treat this as the canonical spec for it. Keep the signup flow itself unchanged (mobile number and OTP only); everything here is collected after the fact, contextually, never as a blocking form. Jamaat affiliation deserves particular care: it is an administrative/community unit, not something derivable from GPS, and it directly powers the Quiz\'s jamaat-level leaderboard (5.9) -- without it, that leaderboard has no way to group anyone. Make it a searchable, admin-maintained list, optional, with a global-leaderboard fallback for anyone who skips it.',
        ['Name: collected once via a short prompt immediately after OTP verification',
         'Location: reuses the single device permission already granted for Namaz times (5.1); never re-requested per feature',
         'City: optional, self-reported, separate from device location -- feeds the Professional Profile Card (5.14) if the user builds one',
         'Jamaat affiliation: optional, searchable, admin-maintained list; powers the Quiz jamaat leaderboard (5.9); unset users see a global leaderboard',
         'Date of birth: collected per family sub-profile, not on the primary account, to trigger Kids Mode under age 13',
         'Displays: level name and badge, total Noor Points, streak badges, league tier, tasbeeh heatmap (respects its existing private/public toggle)',
         'Family sub-profile switcher: up to 5 profiles, add/manage from this screen',
         'Quick links: Safar Passport, Deedar Log, Marhum Memorials created, Mubarak Cards sent and received',
         'Settings: notification preferences, privacy controls, biometric/PIN lock toggle (optional, never the only way back in), language, logout']
    ),
]

for feat_name, priority, mobile_extra, description, pm_note, actions in features:
    add_heading(feat_name, level=2)
    # Priority chip
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after  = Pt(4)
    pcolor = '1B4D3E' if 'P0' in priority else ('B45309' if 'P1' in priority else '15803D')
    bgmap  = {'1B4D3E':'D8F3DC','B45309':'FEF3C7','15803D':'DCFCE7'}
    r = p.add_run(f'  {priority}  ')
    r.bold = True; r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(int(pcolor[0:2],16),int(pcolor[2:4],16),int(pcolor[4:6],16))

    add_paragraph(description, size=11, color=GREY_TEXT, space_after=6)

    if mobile_extra:
        p2 = doc.add_paragraph()
        p2.paragraph_format.space_after = Pt(4)
        r1 = p2.add_run('Mobile-only extras: ')
        r1.bold = True; r1.font.size = Pt(10); r1.font.color.rgb = GREEN_MID
        r2 = p2.add_run(mobile_extra)
        r2.font.size = Pt(10); r2.font.color.rgb = GREY_TEXT

    add_paragraph('PM Note:', bold=True, size=10, color=RGBColor(0x8A,0x5A,0x00), space_after=2)
    add_info_box(pm_note, bg='FFF8E1', accent='8A5A00')

    add_heading('Key Requirements', level=3)
    for action in actions:
        add_bullet(action)
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

page_break()

# ══════════════════════════════════════════════════════════════
# 6  GAMIFICATION SYSTEM
# ══════════════════════════════════════════════════════════════
add_heading('6. Gamification System — Noor Points')
add_paragraph('The gamification layer is inspired by Duolingo\'s proven mechanics — streaks, XP, leagues, daily quests — adapted entirely to the Bohra community context. The currency is called Noor Points (NP) rather than generic XP, reinforcing that every action in the app carries spiritual meaning.', size=11, color=GREY_TEXT, space_after=8)

add_heading('6.1  Noor Points — Earning Table', level=2)
np_data = [
    ('Action',                              'Noor Points'),
    ('Log a prayer on time',                '+15 NP'),
    ('Complete all 5 prayers in a day',     '+50 NP bonus'),
    ('Complete daily tasbeeh goal',         '+20 NP'),
    ('Every 100 tasbeeh counts',            '+5 NP'),
    ('Complete daily quiz',                 '+20 NP'),
    ('Perfect quiz round (all correct)',    '+25 NP'),
    ('Speed bonus (answer < 5 seconds)',    '+5 NP'),
    ('First ziarat check-in ever',          '+100 NP'),
    ('Check in at a new ziarat',            '+40 NP'),
    ('International ziarat check-in',       '+75 NP'),
    ('On-Urus-date check-in',              '2× multiplier'),
    ('Log a Deedar',                        '+50 NP'),
    ('Log first Deedar ever',              '+150 NP'),
    ('Host a Madlis event',                 '+25 NP'),
    ('RSVP Haazir to an event',            '+10 NP'),
    ('Send a Mubarak card',                '+10 NP'),
    ('Card opened by recipient',           '+5 NP bonus'),
    ('Complete a Touched Grass challenge', '+30–75 NP by difficulty'),
    ('Complete all 3 daily quests',        '+50 NP bonus'),
    ('7-day prayer streak',                '+100 NP'),
    ('7-day quiz streak',                  '+75 NP'),
    ('30-day tasbeeh streak',              'Streak badge'),
]
table = doc.add_table(rows=len(np_data), cols=2)
table.alignment = WD_TABLE_ALIGNMENT.LEFT
for i, (action, pts) in enumerate(np_data):
    row = table.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, [action, pts])):
        cell_margins(cell, top=55, bottom=55)
        if i == 0:
            set_cell_bg(cell, '1B4D3E')
            r = cell.paragraphs[0].add_run(text)
            r.bold = True; r.font.size = Pt(10); r.font.color.rgb = WHITE
        else:
            set_cell_bg(cell, 'F0FAF4' if i%2==0 else 'FFFFFF')
            r = cell.paragraphs[0].add_run(text)
            r.font.size = Pt(10); r.font.color.rgb = GREY_TEXT
            if j == 1: r.bold = True; r.font.color.rgb = GREEN_MID
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('6.2  Level System', level=2)
levels = [
    ('Mureed',    'Lvl 1', '0 – 500 NP',        'Basic access, tasbeeh, prayer tracker'),
    ('Talib',     'Lvl 2', '500 – 1,500 NP',     'Quiz leaderboard, custom tasbeeh, Safar Passport'),
    ('Mumtaz',    'Lvl 3', '1,500 – 4,000 NP',   'Streak freeze (2/month), exclusive card templates'),
    ('Mukhlis',   'Lvl 4', '4,000 – 9,000 NP',   'Silver League entry, profile flair, bonus daily quests'),
    ('Khalisa',   'Lvl 5', '9,000 – 18,000 NP',  'XP multiplier weekends, early feature access'),
    ('Muttaqi',   'Lvl 6', '18,000 – 35,000 NP', 'Gold League, special Urus NP multiplier (2×)'),
    ('Muqarrab',  'Lvl 7', '35,000 – 60,000 NP', 'Diamond League, exclusive Muqarrab profile badge'),
    ('Siddiq',    'Lvl 8', '60,000+ NP',          'Gold crown, Hall of Faith listing, Community Elder status'),
]
for name, lvl, xp, perks in levels:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after  = Pt(2)
    r1 = p.add_run(f'{name} · {lvl}')
    r1.bold = True; r1.font.size = Pt(11); r1.font.color.rgb = GREEN_DARK
    r2 = p.add_run(f'  ({xp})  —  {perks}')
    r2.font.size = Pt(10); r2.font.color.rgb = GREY_TEXT
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('6.3  Streaks', level=2)
add_paragraph('Four independent streak trackers run simultaneously: prayer streak, tasbeeh streak, quiz streak, and challenge streak. The overall app streak is the longest of the four.', size=11, color=GREY_TEXT, space_after=6)
for item in [
    ('Streak Freeze', 'Protects streak for one missed day. Earned: 1 freeze per 7 consecutive days. Maximum held: 2 freezes.'),
    ('Streak Repair', 'Miss a day without a freeze? Complete double the daily goal within 24 hours. One repair per month.'),
    ('Streak Society', 'Maintain a 30-day streak to join. Special badge shown on profile visible to other users.'),
    ('Ashara Grace Period', 'All streaks are automatically frozen during the 10 days of Ashara Mubaraka. No user loses a streak during this sacred period.'),
]:
    add_bullet(item[1], bold_prefix=item[0])
doc.add_paragraph().paragraph_format.space_after = Pt(6)

add_heading('6.4  Weekly Leagues', level=2)
add_paragraph('Six league tiers: Seedling → Seeker → Believer → Devoted → Faithful → Siddiq. Leagues reset every Sunday. Top 10 in each tier promote; bottom 5 demote. The Siddiq League (top 50 globally) is invitation-only and features a Hall of Faith public listing.', size=11, color=GREY_TEXT, space_after=6)

add_heading('6.5  Daily Quests', level=2)
add_paragraph('Three quests refresh every day at Fajr time. Completing all three earns a 50 NP bonus. Quests are personalised based on the user\'s recent activity (if they haven\'t quizzed in 3 days, a quiz quest appears). Weekend bonus quests offer higher NP for combined multi-feature activity.', size=11, color=GREY_TEXT, space_after=6)

add_heading('6.6  Seasonal Events', level=2)
seasonal = [
    ('Ashara Mubaraka Challenge', '10 days of Muharram', '2× NP multiplier, exclusive Ashara badge, daily marasiya reflection quest'),
    ('Ramadan 30-Day Challenge',  'Full month of Ramadan','1.5× NP, roza streak tracker, sehri and iftar reminders, 30-day amal list'),
    ('Eid Sprint',                'Eid ul Fitr & ul Adha', '3× NP on Mubarak cards, Eid quiz, exclusive Eid Mubarak badge (rare)'),
    ('Milad un Nabi Special',     'Prophet\'s birthday',  '2× NP on duas and cards, Milad quiz, exclusive Milad badge'),
]
for event, period, details in seasonal:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(2)
    r1 = p.add_run(f'{event}  ')
    r1.bold = True; r1.font.size = Pt(11); r1.font.color.rgb = GREEN_DARK
    r2 = p.add_run(f'({period})')
    r2.font.size = Pt(10); r2.font.color.rgb = GREY_TEXT; r2.italic = True
    add_bullet(details)
doc.add_paragraph().paragraph_format.space_after = Pt(6)
page_break()

# ══════════════════════════════════════════════════════════════
# 7  TECHNICAL ARCHITECTURE
# ══════════════════════════════════════════════════════════════
add_heading('7. Technical Architecture')

add_heading('7.1  Platform Strategy', level=2)
add_paragraph('Three frontend surfaces share a single backend API and database. This ensures all features and data are consistent across platforms and reduces maintenance overhead.', size=11, color=GREY_TEXT, space_after=8)

arch_data = [
    ('Surface',       'Technology',              'Scope'),
    ('Mobile App',    'React Native + Expo',     'iOS and Android. Full feature set including mobile-exclusive features.'),
    ('Web App',       'Next.js + React',         'All features except device-hardware-dependent ones.'),
    ('Admin Panel',   'Next.js (same codebase)', 'Role-gated route (/admin). Web only. Separate login from regular users.'),
    ('Backend API',   'NestJS (Node.js + Fastify)', 'Modular enterprise REST API with @nestjs/platform-fastify, shared by all three frontends.'),
    ('Database',      'PostgreSQL',              'Primary data store. UUID as primary key for all user records.'),
    ('Auth',          'Firebase Auth (OTP)',     'SMS OTP via Firebase. Internal UUID mapped at account creation.'),
    ('Push Notify',   'FCM + APNs',             'Firebase Cloud Messaging (Android) and Apple Push Notification service (iOS).'),
    ('SMS Gateway',   'Twilio',                 'Event invitations and OTP delivery.'),
    ('WhatsApp',      'Twilio / 360dialog',     'WhatsApp Business API. Requires Meta approval. Phase 2.'),
    ('Media Storage', 'AWS S3 / Cloudflare R2', 'Photos, audio files, card assets.'),
    ('Maps',          'Google Maps SDK',         'Ziarat locator, event location, Qibla direction.'),
]
table = doc.add_table(rows=len(arch_data), cols=3)
table.alignment = WD_TABLE_ALIGNMENT.LEFT
for i, row_data in enumerate(arch_data):
    row = table.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, row_data)):
        cell_margins(cell, top=60, bottom=60, left=100, right=100)
        if i == 0:
            set_cell_bg(cell, '1B4D3E')
            r = cell.paragraphs[0].add_run(text)
            r.bold = True; r.font.size = Pt(9.5); r.font.color.rgb = WHITE
        else:
            set_cell_bg(cell, 'F5F5F5' if i%2==0 else 'FFFFFF')
            r = cell.paragraphs[0].add_run(text)
            r.font.size = Pt(9.5); r.font.color.rgb = GREY_TEXT
            if j == 0: r.bold = True
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('7.2  Mobile-Only Features', level=2)
for item in [
    'Azan push notifications (background audio, even when app is closed)',
    'Qibla compass (gyroscope and GPS)',
    'GPS-based Ziarat check-in and Masjid locator',
    'Offline Dua library and prayer times (cached, syncs on reconnect)',
    'Biometric login (Face ID / Touch ID)',
    'Background audio for Dua recitation player with lock-screen controls',
    'Contact import for Madlis guest lists',
    'Home screen widget showing next prayer countdown',
]:
    add_bullet(item)
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('7.3  Backend Architecture (NestJS)', level=2)
add_paragraph(
    'To support the scale, domain isolation, and long-term maintainability of a community super-app, '
    'the backend is built on NestJS with TypeScript using the Fastify HTTP adapter (@nestjs/platform-fastify). '
    'This architecture combines enterprise-grade modularity, declarative security, and dependency injection '
    'with raw execution throughput.', size=11, color=GREY_TEXT, space_after=8
)

for bold_prefix, text in [
    ('Modular Domain Design:',
     'Each feature domain (Auth, Users, PrayerTimes, Tasbeeh, Deedar, Ziarat, Gamification, Events, Notifications, Admin) is encapsulated in an independent NestJS module with its own controllers, services, DTOs, and repository access.'),
    ('Performance via Fastify:',
     'Uses @nestjs/platform-fastify rather than default Express, delivering 2-3x higher JSON throughput and sub-millisecond route handling for high-concurrency prayer time and tasbeeh requests.'),
    ('Job Queues & Scheduling:',
     'Integrates BullMQ backed by Redis for asynchronous background tasks, including prayer time recalculations, daily streak reconciliations, automated anniversary prompts, and push notification fan-outs.'),
    ('Declarative Security & Guards:',
     'NestJS Guards enforce role-based access control (Guest, Registered, Community Verified, Admin, Super Admin). Sensitive routes like Qaiyaam updates require strict dual-admin authorization checks.'),
    ('Database & Type Safety:',
     'PostgreSQL managed through Prisma ORM with UUID primary keys. DTOs validated at runtime with class-validator and automatically compiled into OpenAPI / Swagger schemas for client SDK generation.'),
]:
    add_bullet(text, bold_prefix=bold_prefix)
doc.add_paragraph().paragraph_format.space_after = Pt(8)
page_break()

# ══════════════════════════════════════════════════════════════
# 8  DESIGN LANGUAGE & UX PHILOSOPHY
# ══════════════════════════════════════════════════════════════
add_heading('8. Design Language & UX Philosophy')
add_paragraph(
    'The Dawat App is designed to feel like a game, not a corporate tool. The visual language '
    'is deliberately playful, animated, and reward-driven -- inspired by Duolingo\'s proven '
    'approach to turning a daily habit into something genuinely enjoyable. Every tap should '
    'feel satisfying. Every milestone should feel worth celebrating. The design ambition is: '
    '"If someone sees a screenshot of this app, they should feel a pull to open it."',
    size=11, color=GREY_TEXT, space_after=8)

add_info_box(
    'Design Directive: "Make it feel like a game. Use animation and graphics wherever possible. '
    'Bold colours, chunky UI, real celebrations. Not corporate. Not flat. Not minimal. '
    'The app must feel like Duolingo -- but for the Bohra community."',
    bg='D8F3DC', accent='1B4D3E')

add_heading('8.1  Two-Zone Design System', level=2)
add_paragraph(
    'Not every screen gets the full game treatment. The app operates across two intentionally '
    'distinct visual zones. The contrast between them is deliberate -- it makes the game zone '
    'feel more exciting and the sacred zone feel more reverent. Users will instinctively '
    'understand the shift in tone without being told.',
    size=11, color=GREY_TEXT, space_after=8)

zone_data = [
    ('Zone',         'Screens',                                                  'Tone & Rules'),
    ('Game Zone',    'Home, Quiz, Tasbeeh, Level Up, Leagues, Daily Quests, '
                     'Challenges (Touched Grass)',
                     'Bold, animated, celebratory. Full Duolingo treatment: '
                     'chunky cards, 3D buttons, confetti, floating +NP, '
                     'streak fire, level-up overlays.'),
    ('Sacred Zone',  'Prayer Times, Deedar Log, Marhum Memorial, Dua Library, '
                     'Qaiyaam Sharif card',
                     'Calm, spacious, dignified. Generous white space. No '
                     'confetti, no bouncing elements, no progress bars. '
                     'Mascot does not appear here.'),
    ('Neutral Zone', 'Events, Mubarak Cards, Ziarat, My Account, '
                     'Business Directory, Dua Dariya',
                     'Clean and friendly. Playful where the content is '
                     'light (Cards, Ziarat stamps), calm where the moment '
                     'calls for it. No full Duolingo intensity.'),
]
table_z = doc.add_table(rows=len(zone_data), cols=3)
table_z.alignment = WD_TABLE_ALIGNMENT.LEFT
for i, row_data in enumerate(zone_data):
    row = table_z.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, row_data)):
        cell_margins(cell, top=80, bottom=80, left=110, right=110)
        if i == 0:
            set_cell_bg(cell, '1B4D3E')
            r = cell.paragraphs[0].add_run(text)
            r.bold = True; r.font.size = Pt(10); r.font.color.rgb = WHITE
        else:
            set_cell_bg(cell, 'F0FAF4' if i % 2 == 0 else 'FFFFFF')
            r = cell.paragraphs[0].add_run(text)
            r.font.size = Pt(10); r.font.color.rgb = GREY_TEXT
            if j == 0: r.bold = True
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('8.2  Core Design Tokens', level=2)
add_paragraph(
    'All UI components are built from the following design token set. Designers and '
    'developers must treat these as the single source of truth. Deviations require '
    'explicit sign-off from the product owner.',
    size=11, color=GREY_TEXT, space_after=8)

token_data = [
    ('Token',                'Value',                    'Usage'),
    ('Primary Green',        '#2D6A4F',                  'Buttons, active states, progress bars, checked items, nav icons'),
    ('Deep Green',           '#1B4D3E',                  'Button shadow (3D press), heading text, card borders on active state'),
    ('Amber / Streak',       '#F59E0B',                  'Streak flame, daily quest highlights, bonus NP reward badges'),
    ('Purple / Level',       '#7C3AED',                  'Level badges, league tier markers, achievement unlock screens'),
    ('Red / Wrong',          '#EF4444',                  'Wrong answer feedback, streak-at-risk warning, error states'),
    ('Teal / Ocean',         '#0D9488',                  'Dua Dariya (Bottle Messages) feature accent colour'),
    ('Background: Game',     '#F0F4F0',                  'Game Zone screen backgrounds (soft green-tinted white)'),
    ('Background: Sacred',   '#FFFFFF',                  'Sacred Zone backgrounds -- pure white, no tint'),
    ('Card Border',          '2px solid #E0E0E0',        'All card outlines -- never hairlines, always 2px minimum weight'),
    ('Card Radius',          '16px',                     'Standard card corner rounding'),
    ('Button Radius',        '14px',                     'Primary button corner rounding'),
    ('Button Shadow',        'border-bottom: 5px solid Dark Variant',
                                                          'Bottom-edge shadow that collapses on press -- the Duolingo 3D effect'),
    ('Nav Bar Border',       '2px solid #E8E8E8',        'Top border of bottom navigation bar -- never use shadow here'),
]
table_t = doc.add_table(rows=len(token_data), cols=3)
table_t.alignment = WD_TABLE_ALIGNMENT.LEFT
for i, row_data in enumerate(token_data):
    row = table_t.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, row_data)):
        cell_margins(cell, top=60, bottom=60, left=100, right=100)
        if i == 0:
            set_cell_bg(cell, '1B4D3E')
            r = cell.paragraphs[0].add_run(text)
            r.bold = True; r.font.size = Pt(9.5); r.font.color.rgb = WHITE
        else:
            set_cell_bg(cell, 'F5F5F5' if i % 2 == 0 else 'FFFFFF')
            r = cell.paragraphs[0].add_run(text)
            r.font.size = Pt(9.5); r.font.color.rgb = GREY_TEXT
            if j == 0: r.bold = True
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('8.3  The 3D Press Button (Duolingo Signature)', level=2)
add_paragraph(
    'The single most recognisable Duolingo design pattern is the primary CTA button. It has '
    'a solid-colour face with a darker shade rendered as a bottom border, creating the illusion '
    'of physical depth. When tapped, the button translates 4px downward and the shadow collapses '
    '-- making every tap feel physically satisfying even without haptics. This is mandatory on '
    'every primary call-to-action in the Game Zone.',
    size=11, color=GREY_TEXT, space_after=6)
for item in [
    ('Face colour',   'Primary Green #2D6A4F'),
    ('Shadow colour', 'Deep Green #1B4D3E, rendered as border-bottom: 5px solid'),
    ('Corner radius', '14px'),
    ('Press state',   'translateY(4px) + border-bottom shrinks to 2px. Transition: 80ms ease-out'),
    ('Label style',   'ALL CAPS, weight 700, letter-spacing 0.5px. 1-3 words: "CONTINUE", "LOG PRAYER", "CLAIM REWARD"'),
    ('Ghost variant', 'White face, green label, light grey border + shadow. Used for secondary actions.'),
]:
    add_bullet(item[1], bold_prefix=item[0])
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('8.4  Chunky Cards', level=2)
add_paragraph(
    'Every content card uses a 2px visible border and 16px corner radius. No hairline dividers '
    'anywhere in the app. Cards have coloured accent variants to communicate state at a glance.',
    size=11, color=GREY_TEXT, space_after=6)
card_variants = [
    ('Default card',      '2px #E0E0E0 border, white background. Used for neutral content lists.'),
    ('Green / Active',    '2px #2D6A4F border, #F0FAF4 background. Completed quests, logged prayers, correct answers.'),
    ('Amber / Quest',     '2px #F59E0B border, #FFFBEB background. Active daily quests, streak milestones.'),
    ('Purple / Level',    '2px #7C3AED border, #F5F3FF background. New badge unlocked, level-up rewards.'),
    ('Red / Alert',       '2px #EF4444 border, #FEF2F2 background. Wrong quiz answers, streak-at-risk, errors.'),
]
for variant, detail in card_variants:
    add_bullet(detail, bold_prefix=variant)
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('8.5  Celebration Moments', level=2)
add_paragraph(
    'Every milestone, level-up, and quest completion deserves a full or partial-screen '
    'celebration. These emotional peaks are what keep users coming back. Confetti uses '
    'community-appropriate shapes: stars, crescents, and geometric diamonds -- not generic '
    'Western confetti. All celebration sequences must be skippable with a tap.',
    size=11, color=GREY_TEXT, space_after=6)
celebrations = [
    ('Quest completed',     'Brief confetti burst (stars and crescents). +NP value floats upward from the completed card and fades at the top bar.'),
    ('All quests done',     'Gold banner slides in from top: "All quests done! Masha\'Allah!" Gold star pulse animation. Holds for 2 seconds, then dismisses.'),
    ('Level up',            'Full-screen overlay. Crescent mascot jumps. Confetti fills the screen. New level name in 36px bold. New perks listed below with staggered entrance. "KEEP GOING" button.'),
    ('Streak milestone',    'Animated flame grows on screen. Streak number pulses and scales up. Special banner: "14-Day Streak! Masha\'Allah! You\'re on fire."'),
    ('Perfect quiz round',  'Green flash across all answer cards simultaneously. "+PERFECT!" in large bold text. Bonus NP floated up. Share prompt: "Show your result."'),
    ('Prayer streak 7 days','Prayer log card glows green with a radial pulse. Streak badge animates in. Community share prompt appears below.'),
    ('First Deedar logged', 'Special full-screen moment: dark background, gold crescent, "Your first Deedar logged. A memory you will always keep." Understated and reverent.'),
]
for trigger, behaviour in celebrations:
    add_bullet(behaviour, bold_prefix=trigger)
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('8.6  Typography Direction', level=2)
add_paragraph(
    'The app pairs a rounded display typeface for numbers and scores with a highly legible '
    'neutral sans-serif for body content. The combination reads as "game scoreboard + '
    'trustworthy information" without tipping into either childish or corporate.',
    size=11, color=GREY_TEXT, space_after=6)
for item in [
    ('Display / Game',    'Nunito Bold or Fredoka One. Used for: NP counts, streak numbers, quiz scores, level names, big stat numbers. Weight 700 only.'),
    ('Body text',         'Inter or DM Sans. Used for: descriptions, card body text, settings, instructions. Weights 400 and 500.'),
    ('Minimum size',      '13sp / 13px body text. 11sp for secondary labels. Never go smaller.'),
    ('Sacred Zone type',  'Same typeface but only weights 400 and 500. No display numerics. Generous line height (1.6) for readability.'),
]:
    add_bullet(item[1], bold_prefix=item[0])
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('8.7  Mascot & Illustrated Elements', level=2)
add_paragraph(
    'A community mascot should be commissioned before the Phase 2 launch. The mascot appears '
    'on level-up screens, empty states, onboarding flows, and streak celebrations.',
    size=11, color=GREY_TEXT, space_after=6)
for item in [
    'Design direction: a friendly geometric crescent-moon character with a minimal face expression. Culturally grounded, not cartoonishly Western. Should appeal equally to a 10-year-old and a 50-year-old.',
    'Illustrated spot graphics (lanterns, domes, prayer beads, geometric stars) supplement the mascot across empty states and onboarding cards. All must be custom illustrations -- no generic Islamic clipart.',
    'Phase 1 ships with illustrated icons and confetti animations. The full mascot character is a Phase 2 priority -- begin commissioning at the start of Phase 1.',
    'The mascot must never appear on Sacred Zone screens: Deedar Log, Marhum Memorial, Prayer Times, or the Dua library.',
    'Mascot style reference for the designer brief: geometric, flat-shaded, 3-5 colours maximum, no fine linework (must read clearly at 48x48px).',
]:
    add_bullet(item)
doc.add_paragraph().paragraph_format.space_after = Pt(8)

add_heading('8.8  Animation Principles', level=2)
anim_items = [
    ('Speed',           'Micro-interactions: under 200ms. Card entrances: 250-300ms. Celebration sequences: up to 800ms. Always skippable.'),
    ('Easing',          'Spring physics (slight overshoot, then settle) for element entrances. Ease-out for exits. Linear for progress bar fills.'),
    ('Progress bars',   'Always animate from old value to new value over 600ms when data changes. Never jump instantly -- the fill animation IS the reward.'),
    ('+NP float',       'On every NP earn event, the +NP value floats upward from its source and fades out as it reaches the NP counter in the top bar. Duration: 800ms.'),
    ('Card entrance',   'New cards slide up from 20px below their final position with a simultaneous fade-in. If multiple cards load, stagger each by 60ms.'),
    ('Confetti',        'Use physics-based particle system. Minimum 20 pieces. Shapes: 5-pointed star, crescent, diamond. Colours: Primary Green, Amber, Purple, White. Gravity: fall and disperse over 1.5 seconds.'),
    ('Reduce motion',   'Respect iOS/Android "Reduce Motion" accessibility setting. Substitute all spring and particle animations with a simple fade. Progress bars still animate but over 200ms instead of 600ms.'),
]
for token, detail in anim_items:
    add_bullet(detail, bold_prefix=token)
doc.add_paragraph().paragraph_format.space_after = Pt(6)

page_break()

# ══════════════════════════════════════════════════════════════
# 9  RELEASE ROADMAP
# ══════════════════════════════════════════════════════════════
add_heading('9. Release Roadmap')

phases = [
    ('Phase 1 — MVP', 'Months 1–4', '1B4D3E',
     'Ship the daily-habit core. Validate that prayer tracking, tasbeeh streaks, and the gamification system drive daily returns.',
     ['Namaz Times & Islamic Calendar (with Bohra event data)',
      'Tasbeeh Counter, Library & Activity Heatmap',
      'Moula Deedar Log',
      'Qaiyaam Sharif card',
      'My Account: profile, gamification stats, and family sub-profiles (5.15)',
      'Noor Points, streak system, and level ladder',
      'Daily quests (basic)',
      'Admin Panel v1 (content management, Qaiyaam update)',
      'OTP authentication',
      'Push notifications (prayer, streak alerts)']
    ),
    ('Phase 2 — Community', 'Months 5–9', '2D6A4F',
     'Add social features and viral growth mechanisms. Drive word-of-mouth acquisition.',
     ['Ziarat Explorer, GPS check-ins & Safar Passport',
      'Marhum Memorial Pages',
      'Madlis & Darees Event System (SMS invitations, RSVP)',
      'Mubarak Greeting Cards',
      'Deeni & Duniya Quiz with leagues',
      'Touched Grass Challenges',
      'Weekly league system',
      'Seasonal gamification events (Ashara, Ramadan, Eid)',
      'WhatsApp Business API integration for events',
      'Qaiyaam Sharif Noor Trail: community "suggest an update" & "report incorrect entry" flows (two-admin approval)',
      'Tasbeeh Library themes: Prayer Bead Ring, Heartbeat Pulse, Noor Glow, and Image Reveal counter visualisations (admin-suggested per tasbeeh, user-overridable)']
    ),
    ('Phase 3 — Scale', 'Months 10–18', '52B788',
     'Expand the feature surface, light monetisation, and language support.',
     ['Dua Dariya (Bottle Messages) — with moderation infrastructure',
      'Bohra Business Directory',
      'Amal Checklist',
      'Lisan al-Dawat UI language option',
      'Audio Dua library with background playback',
      'Monetisation: event credit bundles, optional premium features',
      'Community verification system for trusted contributors',
      'PDF export of Deedar Log as keepsake']
    ),
]
for phase_name, timeline, color_hex, goal, items in phases:
    add_heading(phase_name + f'  ({timeline})', level=2)
    add_paragraph(goal, size=11, color=GREY_TEXT, space_after=4)
    for item in items:
        add_bullet(item)
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

page_break()

# ══════════════════════════════════════════════════════════════
# 10  RISK REGISTER
# ══════════════════════════════════════════════════════════════
add_heading('10. Risk Register')
risks = [
    ('Religious Accuracy',       'HIGH',    'Incorrect Namaz times, dua text, tasbeeh meanings/occasion guidance, or calendar dates would severely damage credibility. All religious content -- including the Tasbeeh Library repository -- must be reviewed by an authorised religious authority before the app goes live.'),
    ('Qaiyaam Sharif Data',      'HIGH',    'Incorrect information about Aqa Moula TUS is a serious trust failure with no recovery. Only a small, designated admin team should have write access. Consider two-admin approval for publish. Community-submitted suggestions and reports on the Noor Trail history (Phase 2) must route through this same approval queue and never publish directly.'),
    ('Marhum Memorial Privacy',  'HIGH',    'If a memorial page is discovered by unintended visitors, the emotional and reputational damage is severe. Implement: no public indexing, no SEO crawling, robots.txt exclusion, and optional page password.'),
    ('Dua Dariya Moderation',    'HIGH',    'Anonymous messaging can be misused even in a religious community. Do not ship this feature without AI content filtering and human moderation capacity in place. Daily send limits and full traceability for the moderation team are mandatory.'),
    ('WhatsApp API Approval',    'MEDIUM',  'Meta\'s WhatsApp Business API requires pre-approved message templates and approval can take 4–8 weeks. Begin the application process at project start. Do not block Phase 2 events launch on this — SMS is a sufficient fallback.'),
    ('Photo Moderation (Ziarat)','MEDIUM',  'Community-uploaded photos near sacred sites must be appropriate. Implement user reporting, admin review queue, and one-strike removal policy before the ziarat photo feed goes live.'),
    ('Notification Overload',    'MEDIUM',  'The app generates 6+ types of push notifications. Without a priority system and per-type user controls, notification fatigue will cause users to disable all alerts. Design a notification centre before Phase 2.'),
    ('Number Change / Recovery', 'LOW',     'If a user loses access to their registered number, they lose account access. Provide a secondary recovery option: an email address or a linked family member\'s number that can vouch for identity.'),
]
risk_colors = {'HIGH': ('FFEAEA','C0000A'), 'MEDIUM': ('FFF3E0','B45309'), 'LOW': ('F0FDF4','15803D')}
for risk, level, desc in risks:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after  = Pt(2)
    r1 = p.add_run(risk + '  ')
    r1.bold = True; r1.font.size = Pt(11); r1.font.color.rgb = GREEN_DARK
    bg, fg = risk_colors[level]
    r2 = p.add_run(f'  {level}  ')
    r2.bold = True; r2.font.size = Pt(9)
    r2.font.color.rgb = RGBColor(int(fg[0:2],16),int(fg[2:4],16),int(fg[4:6],16))
    add_paragraph(desc, size=10.5, color=GREY_TEXT, space_after=4)

page_break()

# ══════════════════════════════════════════════════════════════
# 11  SUCCESS METRICS
# ══════════════════════════════════════════════════════════════
add_heading('11. Success Metrics & KPIs')

add_heading('11.1  North Star Metric', level=2)
add_info_box('DAU / MAU ratio ≥ 40% by Month 12.\n\nA ratio above 40% signals the app has become a genuine daily habit, not just an occasional reference tool. Prayer tracking and tasbeeh streaks are the primary drivers of daily return.', bg='D8F3DC', accent='1B4D3E')

add_heading('11.2  Feature-Level KPIs', level=2)
kpi_data = [
    ('Feature',                 'Metric',                           '12-Month Target'),
    ('Tasbeeh',                 'Users with 7-day+ streak',         '30% of registered users'),
    ('Prayer Tracker',          'Users logging ≥ 3 prayers/day',    '25% of registered users'),
    ('Quiz',                        'Daily quiz completion rate',              '20% of registered users'),
    ('Mubarak Cards',               'Cards sent per month',                   '100,000+'),
    ('Events / Madlis',             'Events created per month',               '5,000+'),
    ('Ziarat Check-ins',            'Check-ins per month',                    '10,000+'),
    ('Marhum Memorials',            'Memorial pages created',                 '5,000+'),
    ('Professional Profiles',       'Profiles created & shared externally',   '8,000+'),
    ('Acquisition via Cards/Links', 'New installs from shared links',         '30% of new users'),
    ('Leagues',                     'Users participating in a league',        '40% of registered users'),
]
table = doc.add_table(rows=len(kpi_data), cols=3)
table.alignment = WD_TABLE_ALIGNMENT.LEFT
for i, row_data in enumerate(kpi_data):
    row = table.rows[i]
    for j, (cell, text) in enumerate(zip(row.cells, row_data)):
        cell_margins(cell, top=60, bottom=60, left=100, right=100)
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after  = Pt(0)
        run = p.add_run(text)
        run.font.size = Pt(10)
        if i == 0:
            run.bold = True
            run.font.color.rgb = WHITE
            set_cell_bg(cell, '1B4D3E')
        else:
            run.font.color.rgb = GREY_TEXT
            if i % 2 == 0:
                set_cell_bg(cell, 'F5F5F5')
            else:
                set_cell_bg(cell, 'FFFFFF')
remove_borders(table)

# -- Section 12: Out of Scope ---------------------------------------------------
page_break()
add_heading('12.  Out of Scope', level=1)
add_paragraph(
    'The following items are explicitly excluded from the current product scope. They may be revisited in future roadmap cycles.',
    size=11, color=GREY_TEXT, space_after=8
)
oos_items = [
    ('Multi-jamaat / multi-tenant administration',
     'Each jamaat operates independently. A federated super-admin layer is not planned.'),
    ('Live audio or video streaming',
     'Majlis or waaz streaming is not part of this product. Third-party platforms (YouTube, Zoom) serve this need adequately.'),
    ('E-commerce or marketplace',
     'Bohra business listings are informational only. No in-app purchasing, payment processing, or order management.'),
    ('Social feed / timeline',
     'There is no news feed, like/share mechanic, or algorithmic content ranking. This is not a social media platform.'),
    ('Chat or messaging',
     'Direct messaging between users is out of scope. Community connection is facilitated through events, profiles, and shared activities.'),
    ('Gamified leaderboard for Marhum Memorials',
     'Memorial pages are intentionally excluded from all competitive mechanics.'),
    ('Non-Bohra community support',
     'The app is designed exclusively for the Dawoodi Bohra community. No multi-faith or open-community mode is planned.'),
]
for title, detail in oos_items:
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after  = Pt(3)
    r1 = p.add_run(title + ': ')
    r1.bold = True; r1.font.size = Pt(11); r1.font.color.rgb = GREEN_DARK
    r2 = p.add_run(detail)
    r2.font.size = Pt(11); r2.font.color.rgb = GREY_TEXT

# -- Save ----------------------------------------------------------------------
_out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Dawat_App_PRD.docx')
doc.save(_out_path)
print(f'Done. PRD saved to {_out_path}')
