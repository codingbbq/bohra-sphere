import { NativeModules } from 'react-native';
import {
  buildEventRsvpUrl,
  buildGoogleMapsSearchUrl,
  CommunityEventItem,
  computeEventRsvpStats,
  CreateCommunityEventPayload,
  DispatchInvitesPayload,
  DispatchInvitesResult,
  EventGuestItem,
  EventOccasionType,
  formatGregorianDisplayDate,
  formatHijriDisplayDate,
  getDefaultInviteTemplate,
  getTodayIsoDate,
  gregorianToJdn,
  gregorianToMisri,
  ImportGuestInput,
  InviteChannel,
  InviteDeliveryStatus,
  jdnToGregorian,
  normalizePhoneNumber,
  parseIsoDate,
  RsvpStatus,
} from '@bohra-sphere/shared-types';
import { API_BASE_URL } from './calendarApi';

declare const process: { env?: Record<string, string | undefined> };

export function resolveWebBaseUrl(): string {
  const configured = process.env?.EXPO_PUBLIC_WEB_URL;
  if (
    configured &&
    !configured.includes('localhost') &&
    !configured.includes('127.0.0.1')
  ) {
    return configured.replace(/\/$/, '');
  }

  const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
  if (scriptURL) {
    const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?\//);
    if (match && match[1] && match[1] !== 'localhost' && match[1] !== '127.0.0.1') {
      return `http://${match[1]}:9000`;
    }
  }

  return configured ? configured.replace(/\/$/, '') : 'http://localhost:9000';
}

export const WEB_BASE_URL = resolveWebBaseUrl();

/**
 * Rewrites localhost:9000 RSVP URLs returned by a local dev API to the LAN IP
 * so invites sent from a physical phone open on the recipient's browser over Wi-Fi.
 */
function normalizeEventUrlsForDevice(item: CommunityEventItem): CommunityEventItem {
  const rsvpUrl =
    item.rsvpUrl.includes('localhost:9000') || item.rsvpUrl.includes('127.0.0.1:9000')
      ? buildEventRsvpUrl(WEB_BASE_URL, item.slug)
      : item.rsvpUrl;
  return {
    ...item,
    rsvpUrl,
  };
}

export function getInitialOfflineEvents(): CommunityEventItem[] {
  const todayIso = getTodayIsoDate();
  const p = parseIsoDate(todayIso);
  const futureIso = jdnToGregorian(gregorianToJdn(p.year, p.month, p.day) + 6).isoDate;
  const misri = gregorianToMisri(futureIso);
  const slug = 'darees-1448demo';
  const venueAddress = 'Saifee Mahal Jamaatkhana Hall, Mumbai';
  const createdAt = new Date().toISOString();

  const guests: EventGuestItem[] = [
    {
      id: 'offline-guest-1',
      eventId: 'offline-event-1',
      inviteToken: 'inv_shabbir01',
      name: 'Shabbir Bhai',
      phoneRaw: '+91 98201 11223',
      phoneNormalized: '+919820111223',
      channel: InviteChannel.PERSONAL_WHATSAPP,
      deliveryStatus: InviteDeliveryStatus.SENT,
      sentAt: createdAt,
      rsvpStatus: RsvpStatus.YES,
      respondedAt: createdAt,
    },
    {
      id: 'offline-guest-2',
      eventId: 'offline-event-1',
      inviteToken: 'inv_mufaddal02',
      name: 'Mufaddal Bhai',
      phoneRaw: '+91 98202 33445',
      phoneNormalized: '+919820233445',
      channel: InviteChannel.CARRIER_SMS,
      deliveryStatus: InviteDeliveryStatus.SENT,
      sentAt: createdAt,
      rsvpStatus: RsvpStatus.YES,
      respondedAt: createdAt,
    },
    {
      id: 'offline-guest-3',
      eventId: 'offline-event-1',
      inviteToken: 'inv_husain03',
      name: 'Husain Bhai',
      phoneRaw: '+91 98203 55667',
      phoneNormalized: '+919820355667',
      channel: InviteChannel.CARRIER_SMS,
      deliveryStatus: InviteDeliveryStatus.SENT,
      sentAt: createdAt,
      rsvpStatus: RsvpStatus.NO,
      respondedAt: createdAt,
    },
    {
      id: 'offline-guest-4',
      eventId: 'offline-event-1',
      inviteToken: 'inv_fatema04',
      name: 'Fatema Ben',
      phoneRaw: '+91 98204 77889',
      phoneNormalized: '+919820477889',
      channel: InviteChannel.SHARE_LINK,
      deliveryStatus: InviteDeliveryStatus.NOT_SENT,
      rsvpStatus: RsvpStatus.PENDING,
    },
  ];

  return [
    {
      id: 'offline-event-1',
      slug,
      hostName: 'Idrish Bhai',
      title: 'Shukrana Theris (Darees) & Salawaat Jaman',
      occasionType: EventOccasionType.DAREES,
      notes: 'Kindly join us with family for Darees recitation followed by Salawaat Jaman.',
      customMessage: getDefaultInviteTemplate(EventOccasionType.DAREES),
      isoDate: futureIso,
      gregorianFormatted: formatGregorianDisplayDate(futureIso),
      hijriYear: misri.year,
      hijriMonth: misri.month,
      hijriDay: misri.day,
      hijriFormatted: formatHijriDisplayDate(futureIso),
      startTime: '07:30 PM',
      endTime: '09:30 PM',
      venueAddress,
      googleMapsUrl: buildGoogleMapsSearchUrl(venueAddress),
      rsvpUrl: buildEventRsvpUrl(WEB_BASE_URL, slug),
      stats: computeEventRsvpStats(guests),
      guests,
      createdAt,
    },
  ];
}

async function fetchWithTimeout(url: string, options?: RequestInit, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchCommunityEventsRequest(): Promise<{
  events: CommunityEventItem[];
  fromBackend: boolean;
}> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/events`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as CommunityEventItem[];
    return {
      events: data.map(normalizeEventUrlsForDevice),
      fromBackend: true,
    };
  } catch {
    return {
      events: getInitialOfflineEvents(),
      fromBackend: false,
    };
  }
}

export async function createCommunityEventRequest(
  payload: CreateCommunityEventPayload,
): Promise<{ event: CommunityEventItem; synced: boolean }> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/events`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      4500,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const created = (await res.json()) as CommunityEventItem;
    return { event: normalizeEventUrlsForDevice(created), synced: true };
  } catch {
    const misri = gregorianToMisri(payload.isoDate);
    const slug = `${payload.occasionType.toLowerCase()}-${Math.random().toString(36).slice(2, 8)}`;
    const localItem: CommunityEventItem = {
      id: `local-evt-${Date.now()}`,
      slug,
      hostName: payload.hostName.trim(),
      title: payload.title.trim(),
      occasionType: payload.occasionType,
      notes: payload.notes?.trim(),
      customMessage:
        payload.customMessage?.trim() || getDefaultInviteTemplate(payload.occasionType),
      isoDate: payload.isoDate,
      gregorianFormatted: formatGregorianDisplayDate(payload.isoDate),
      hijriYear: misri.year,
      hijriMonth: misri.month,
      hijriDay: misri.day,
      hijriFormatted: formatHijriDisplayDate(payload.isoDate),
      startTime: payload.startTime.trim(),
      endTime: payload.endTime?.trim(),
      venueAddress: payload.venueAddress.trim(),
      googleMapsUrl: buildGoogleMapsSearchUrl(payload.venueAddress),
      rsvpUrl: buildEventRsvpUrl(WEB_BASE_URL, slug),
      stats: {
        totalInvited: 0,
        yesCount: 0,
        noCount: 0,
        pendingCount: 0,
        sentCount: 0,
      },
      guests: [],
      createdAt: new Date().toISOString(),
    };
    return { event: localItem, synced: false };
  }
}

export async function importEventGuestsRequest(
  currentEvent: CommunityEventItem,
  guestsToImport: ImportGuestInput[],
): Promise<CommunityEventItem> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/events/${encodeURIComponent(currentEvent.id)}/guests`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guests: guestsToImport }),
      },
      5000,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const updated = (await res.json()) as CommunityEventItem;
    return normalizeEventUrlsForDevice(updated);
  } catch {
    const merged = [...currentEvent.guests];
    for (const raw of guestsToImport) {
      const cleanName = raw.name.trim();
      if (!cleanName) continue;
      const phoneNorm = normalizePhoneNumber(raw.phone);
      const exists = phoneNorm
        ? merged.find((g) => g.phoneNormalized === phoneNorm)
        : merged.find((g) => g.name.toLowerCase() === cleanName.toLowerCase());

      if (!exists) {
        merged.push({
          id: `local-gst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          eventId: currentEvent.id,
          inviteToken: `inv_${Math.random().toString(36).slice(2, 10)}`,
          name: cleanName,
          phoneRaw: raw.phone?.trim(),
          phoneNormalized: phoneNorm,
          channel: InviteChannel.SHARE_LINK,
          deliveryStatus: InviteDeliveryStatus.NOT_SENT,
          rsvpStatus: RsvpStatus.PENDING,
        });
      }
    }
    return {
      ...currentEvent,
      guests: merged,
      stats: computeEventRsvpStats(merged),
    };
  }
}

export async function dispatchEventInvitesRequest(
  currentEvent: CommunityEventItem,
  payload: DispatchInvitesPayload,
): Promise<{
  result: DispatchInvitesResult;
  updatedEvent: CommunityEventItem;
}> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/events/${encodeURIComponent(currentEvent.id)}/send`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      8000,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const result = (await res.json()) as DispatchInvitesResult;
    const updatedEvent: CommunityEventItem = {
      ...currentEvent,
      ...(payload.customMessage !== undefined
        ? { customMessage: payload.customMessage }
        : {}),
      guests: result.updatedGuests,
      stats: computeEventRsvpStats(result.updatedGuests),
    };
    return { result, updatedEvent };
  } catch {
    const targetIds =
      payload.guestIds && payload.guestIds.length > 0
        ? new Set(payload.guestIds)
        : null;
    const nowIso = new Date().toISOString();
    const updatedGuests = currentEvent.guests.map((g) => {
      if (targetIds && !targetIds.has(g.id)) return g;
      return {
        ...g,
        channel: payload.channel,
        deliveryStatus: InviteDeliveryStatus.SENT,
        sentAt: nowIso,
      };
    });
    const updatedEvent: CommunityEventItem = {
      ...currentEvent,
      ...(payload.customMessage !== undefined
        ? { customMessage: payload.customMessage }
        : {}),
      guests: updatedGuests,
      stats: computeEventRsvpStats(updatedGuests),
    };
    return {
      result: {
        eventId: currentEvent.id,
        channel: payload.channel,
        provider: 'local-offline-fallback',
        totalProcessed: targetIds ? targetIds.size : updatedGuests.length,
        sentCount: targetIds ? targetIds.size : updatedGuests.length,
        failedCount: 0,
        updatedGuests,
      },
      updatedEvent,
    };
  }
}

export async function deleteCommunityEventRequest(eventId: string): Promise<void> {
  try {
    await fetchWithTimeout(`${API_BASE_URL}/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
  } catch {
    // Already removed optimistically on client
  }
}
