import {
  GREGORIAN_MONTHS,
  gregorianToJdn,
  gregorianToMisri,
  parseIsoDate,
  WEEKDAY_NAMES_SHORT,
} from './misri-calendar.js';

export enum EventOccasionType {
  DAREES = 'DAREES',
  MAJLIS = 'MAJLIS',
  WEDDING = 'WEDDING',
  MILAD = 'MILAD',
  URUS = 'URUS',
  GATHERING = 'GATHERING',
}

export enum RsvpStatus {
  PENDING = 'PENDING',
  YES = 'YES',
  NO = 'NO',
}

export enum InviteChannel {
  CARRIER_SMS = 'CARRIER_SMS',
  PERSONAL_WHATSAPP = 'PERSONAL_WHATSAPP',
  CLOUD_SMS = 'CLOUD_SMS',
  CLOUD_WHATSAPP = 'CLOUD_WHATSAPP',
  SHARE_LINK = 'SHARE_LINK',
}

export enum InviteDeliveryStatus {
  NOT_SENT = 'NOT_SENT',
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

export interface OccasionThemeMeta {
  label: string;
  shortLabel: string;
  icon: string;
  colorHex: string;
  accentBg: string;
  borderHex: string;
}

export const EVENT_OCCASION_META: Record<EventOccasionType, OccasionThemeMeta> = {
  [EventOccasionType.DAREES]: {
    label: 'Theris / Darees',
    shortLabel: 'Darees',
    icon: '🕯️',
    colorHex: '#1b4d3e',
    accentBg: '#d8f3dc',
    borderHex: '#2d6a4f',
  },
  [EventOccasionType.MAJLIS]: {
    label: 'Madlis / Majlis',
    shortLabel: 'Majlis',
    icon: '🕌',
    colorHex: '#0f766e',
    accentBg: '#ccfbf1',
    borderHex: '#14b8a6',
  },
  [EventOccasionType.WEDDING]: {
    label: 'Wedding / Shadi',
    shortLabel: 'Wedding',
    icon: '💍',
    colorHex: '#b45309',
    accentBg: '#fef3c7',
    borderHex: '#f59e0b',
  },
  [EventOccasionType.MILAD]: {
    label: 'Salgirah / Milad',
    shortLabel: 'Milad',
    icon: '🎉',
    colorHex: '#1d4ed8',
    accentBg: '#dbeafe',
    borderHex: '#3b82f6',
  },
  [EventOccasionType.URUS]: {
    label: 'Urus / Fatiha',
    shortLabel: 'Urus',
    icon: '🌿',
    colorHex: '#9a3412',
    accentBg: '#ffedd5',
    borderHex: '#ea580c',
  },
  [EventOccasionType.GATHERING]: {
    label: 'General Gathering',
    shortLabel: 'Gathering',
    icon: '🤝',
    colorHex: '#334155',
    accentBg: '#e2e8f0',
    borderHex: '#64748b',
  },
};

export interface EventRsvpStats {
  totalInvited: number;
  yesCount: number;
  noCount: number;
  pendingCount: number;
  sentCount: number;
}

export interface EventGuestItem {
  id: string;
  eventId: string;
  inviteToken: string;
  name: string;
  phoneRaw?: string;
  phoneNormalized?: string;
  channel: InviteChannel;
  deliveryStatus: InviteDeliveryStatus;
  sentAt?: string;
  openedAt?: string;
  rsvpStatus: RsvpStatus;
  respondedAt?: string;
}

export interface CommunityEventItem {
  id: string;
  slug: string;
  hostName: string;
  title: string;
  occasionType: EventOccasionType;
  notes?: string;
  customMessage?: string;
  isoDate: string; // YYYY-MM-DD
  gregorianFormatted: string;
  hijriYear: number;
  hijriMonth: number;
  hijriDay: number;
  hijriFormatted: string;
  startTime: string;
  endTime?: string;
  venueAddress: string;
  googleMapsUrl: string;
  rsvpUrl: string;
  stats: EventRsvpStats;
  guests: EventGuestItem[];
  createdAt: string;
}

export interface PublicEventCardResponse {
  slug: string;
  hostName: string;
  title: string;
  occasionType: EventOccasionType;
  notes?: string;
  isoDate: string;
  gregorianFormatted: string;
  hijriFormatted: string;
  startTime: string;
  endTime?: string;
  venueAddress: string;
  googleMapsUrl: string;
  invitedGuest?: {
    name: string;
    rsvpStatus: RsvpStatus;
    respondedAt?: string;
  };
}

export interface CreateCommunityEventPayload {
  hostName: string;
  title: string;
  occasionType: EventOccasionType;
  notes?: string;
  customMessage?: string;
  isoDate: string; // YYYY-MM-DD
  startTime: string;
  endTime?: string;
  venueAddress: string;
  syncToCalendar?: boolean;
}

export interface UpdateCommunityEventPayload {
  hostName?: string;
  title?: string;
  occasionType?: EventOccasionType;
  notes?: string;
  customMessage?: string;
  isoDate?: string;
  startTime?: string;
  endTime?: string;
  venueAddress?: string;
}

export interface ImportGuestInput {
  name: string;
  phone?: string;
}

export interface BulkImportGuestsPayload {
  guests: ImportGuestInput[];
}

export interface DispatchInvitesPayload {
  channel: InviteChannel;
  customMessage?: string;
  guestIds?: string[];
  markOnly?: boolean;
}

export interface DispatchInvitesResult {
  eventId: string;
  channel: InviteChannel;
  provider: string;
  totalProcessed: number;
  sentCount: number;
  failedCount: number;
  updatedGuests: EventGuestItem[];
}

export interface SubmitPublicRsvpPayload {
  status: RsvpStatus.YES | RsvpStatus.NO;
  inviteToken?: string;
  guestName?: string;
  guestPhone?: string;
}

export function normalizePhoneNumber(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 6) return undefined;
  return hasPlus ? `+${digits}` : digits;
}

export function buildGoogleMapsSearchUrl(address: string): string {
  const query = encodeURIComponent(address.trim());
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export function buildEventRsvpUrl(
  webBaseUrl: string,
  slug: string,
  inviteToken?: string,
): string {
  const cleanBase = webBaseUrl.replace(/\/$/, '');
  const base = `${cleanBase}/e/${encodeURIComponent(slug)}`;
  return inviteToken ? `${base}?t=${encodeURIComponent(inviteToken)}` : base;
}

export function formatGregorianDisplayDate(isoDate: string): string {
  const parts = parseIsoDate(isoDate);
  const jdn = gregorianToJdn(parts.year, parts.month, parts.day);
  const weekday = WEEKDAY_NAMES_SHORT[(jdn + 1) % 7] || '';
  const monthShort = GREGORIAN_MONTHS[parts.month - 1]?.shortName || '';
  return `${weekday}, ${parts.day} ${monthShort} ${parts.year}`;
}

export function formatHijriDisplayDate(isoDate: string): string {
  const misri = gregorianToMisri(isoDate);
  return `${misri.day} ${misri.monthName} ${misri.year}H`;
}

export function computeEventRsvpStats(
  guests: ReadonlyArray<Pick<EventGuestItem, 'rsvpStatus' | 'deliveryStatus'>>,
): EventRsvpStats {
  let yesCount = 0;
  let noCount = 0;
  let pendingCount = 0;
  let sentCount = 0;

  for (const g of guests) {
    if (g.rsvpStatus === RsvpStatus.YES) yesCount += 1;
    else if (g.rsvpStatus === RsvpStatus.NO) noCount += 1;
    else pendingCount += 1;

    if (
      g.deliveryStatus === InviteDeliveryStatus.SENT ||
      g.deliveryStatus === InviteDeliveryStatus.DELIVERED ||
      g.deliveryStatus === InviteDeliveryStatus.QUEUED
    ) {
      sentCount += 1;
    }
  }

  return {
    totalInvited: guests.length,
    yesCount,
    noCount,
    pendingCount,
    sentCount,
  };
}

export function getDefaultInviteTemplate(occasionType: EventOccasionType): string {
  switch (occasionType) {
    case EventOccasionType.DAREES:
    case EventOccasionType.MAJLIS:
    case EventOccasionType.URUS:
      return [
        'Salaam {{guestGreeting}},',
        '',
        'With dua & warm regards, {{hostName}} cordially invites you to:',
        '',
        '✨ {{eventTitle}} ({{occasionLabel}})',
        '🗓 {{gregorianDate}} · {{hijriDate}}',
        '🕖 {{timeLine}}',
        '📍 {{venueAddress}}',
        '',
        '🗺 Directions: {{googleMapsUrl}}',
        '📩 Please RSVP (Yes / No): {{rsvpUrl}}',
      ].join('\n');
    case EventOccasionType.WEDDING:
      return [
        'Salaam {{guestGreeting}},',
        '',
        '{{hostName}} & family joyfully invite you to celebrate:',
        '',
        '💍 {{eventTitle}}',
        '🗓 {{gregorianDate}} ({{hijriDate}})',
        '🕖 {{timeLine}}',
        '📍 {{venueAddress}}',
        '',
        '🗺 Venue Map: {{googleMapsUrl}}',
        '📩 Kindly RSVP (Yes / No): {{rsvpUrl}}',
      ].join('\n');
    default:
      return [
        'Salaam {{guestGreeting}},',
        '',
        'You are invited by {{hostName}} to:',
        '',
        '✨ {{eventTitle}}',
        '🗓 {{gregorianDate}} · {{hijriDate}}',
        '🕖 {{timeLine}}',
        '📍 {{venueAddress}}',
        '',
        '🗺 Map: {{googleMapsUrl}}',
        '📩 RSVP (Yes / No): {{rsvpUrl}}',
      ].join('\n');
  }
}

export interface RenderInviteMessageParams {
  template?: string;
  occasionType: EventOccasionType;
  hostName: string;
  title: string;
  isoDate: string;
  startTime: string;
  endTime?: string;
  venueAddress: string;
  rsvpUrl: string;
  guestName?: string;
}

export function renderEventInviteMessage(params: RenderInviteMessageParams): string {
  const baseTemplate =
    params.template && params.template.trim().length > 0
      ? params.template
      : getDefaultInviteTemplate(params.occasionType);

  const meta = EVENT_OCCASION_META[params.occasionType] || EVENT_OCCASION_META.GATHERING;
  const gregorianDate = formatGregorianDisplayDate(params.isoDate);
  const hijriDate = formatHijriDisplayDate(params.isoDate);
  const timeLine = params.endTime
    ? `${params.startTime} – ${params.endTime}`
    : params.startTime;
  const googleMapsUrl = buildGoogleMapsSearchUrl(params.venueAddress);
  const cleanGuest = params.guestName?.trim();

  let rendered = baseTemplate
    .replace(/\{\{guestGreeting\}\}/g, cleanGuest ? ` ${cleanGuest}` : '')
    .replace(/\{\{guestName\}\}/g, cleanGuest || 'Guest')
    .replace(/\{\{hostName\}\}/g, params.hostName.trim())
    .replace(/\{\{eventTitle\}\}/g, params.title.trim())
    .replace(/\{\{occasionLabel\}\}/g, meta.label)
    .replace(/\{\{gregorianDate\}\}/g, gregorianDate)
    .replace(/\{\{hijriDate\}\}/g, hijriDate)
    .replace(/\{\{timeLine\}\}/g, timeLine)
    .replace(/\{\{startTime\}\}/g, params.startTime)
    .replace(/\{\{venueAddress\}\}/g, params.venueAddress.trim())
    .replace(/\{\{googleMapsUrl\}\}/g, googleMapsUrl)
    .replace(/\{\{rsvpUrl\}\}/g, params.rsvpUrl);

  // Clean up "Salaam  Name," double space or "Salaam ," when no guest name
  rendered = rendered.replace(/^Salaam\s+,/m, 'Salaam,').replace(/^Salaam {2,}/m, 'Salaam ');

  // Ensure RSVP link is always present even if user edited the custom message body and removed placeholders
  if (!rendered.includes(params.rsvpUrl)) {
    rendered += `\n\n🗺 Map: ${googleMapsUrl}\n📩 RSVP (Yes / No): ${params.rsvpUrl}`;
  }

  return rendered;
}
