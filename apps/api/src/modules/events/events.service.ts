import { randomBytes } from 'crypto';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildEventRsvpUrl,
  buildGoogleMapsSearchUrl,
  CalendarAnchorType,
  CalendarEventTag,
  CalendarRecurrence,
  CommunityEventItem,
  computeEventRsvpStats,
  DispatchInvitesResult,
  EventGuestItem,
  EventOccasionType,
  formatGregorianDisplayDate,
  formatHijriDisplayDate,
  getDefaultInviteTemplate,
   getTodayIsoDate,
  gregorianToJdn,
  gregorianToMisri,
  InviteChannel,
  InviteDeliveryStatus,
  jdnToGregorian,
  normalizePhoneNumber,
  parseIsoDate,
  PublicEventCardResponse,
  renderEventInviteMessage,
  RsvpStatus,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { CalendarService } from '../calendar/calendar.service';
import {
  CreateCommunityEventDto,
  UpdateCommunityEventDto,
} from './dto/create-community-event.dto';
import {
  BulkImportGuestsDto,
  DispatchInvitesDto,
  SubmitPublicRsvpDto,
} from './dto/guests-and-rsvp.dto';
import { InvitationDispatcherService } from './invitation-dispatcher.service';

interface FallbackGuestRecord {
  id: string;
  eventId: string;
  inviteToken: string;
  name: string;
  phoneRaw?: string;
  phoneNormalized?: string;
  channel: InviteChannel;
  deliveryStatus: InviteDeliveryStatus;
  externalMessageId?: string;
  sentAt?: string;
  openedAt?: string;
  rsvpStatus: RsvpStatus;
  respondedAt?: string;
  createdAt: string;
}

interface FallbackEventRecord {
  id: string;
  slug: string;
  hostName: string;
  title: string;
  occasionType: EventOccasionType;
  notes?: string;
  customMessage?: string;
  isoDate: string;
  hijriYear: number;
  hijriMonth: number;
  hijriDay: number;
  startTime: string;
  endTime?: string;
  venueAddress: string;
  createdAt: string;
  guests: FallbackGuestRecord[];
}

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);
  private readonly fallbackEvents: FallbackEventRecord[] = [];
  private readonly rsvpRateBuckets = new Map<
    string,
    { count: number; resetAtMs: number }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly calendarService: CalendarService,
    private readonly dispatcher: InvitationDispatcherService,
  ) {
    this.seedInitialFallbackEvent();
  }

  private getWebBaseUrl(): string {
    return (
      this.config.get<string>('PUBLIC_WEB_URL') ||
      this.config.get<string>('NEXT_PUBLIC_WEB_URL') ||
      'http://localhost:9000'
    ).replace(/\/$/, '');
  }

  private generateSlug(occasionType: EventOccasionType): string {
    const prefix = occasionType.toLowerCase();
    const token = randomBytes(4).toString('hex');
    return `${prefix}-${token}`;
  }

  private generateInviteToken(): string {
    return `inv_${randomBytes(6).toString('hex')}`;
  }

  private seedInitialFallbackEvent(): void {
    const todayIso = getTodayIsoDate();
    const parts = parseIsoDate(todayIso);
    const futureIso = jdnToGregorian(
      gregorianToJdn(parts.year, parts.month, parts.day) + 6,
    ).isoDate;
    const misri = gregorianToMisri(futureIso);
    const eventId = 'sample-event-darees-1';
    const createdAt = new Date().toISOString();

    this.fallbackEvents.push({
      id: eventId,
      slug: 'darees-1448demo',
      hostName: 'Idrish Bhai',
      title: 'Shukrana Theris (Darees) & Salawaat Jaman',
      occasionType: EventOccasionType.DAREES,
      notes: 'Kindly join us with family for Darees recitation followed by Salawaat Jaman.',
      customMessage: getDefaultInviteTemplate(EventOccasionType.DAREES),
      isoDate: futureIso,
      hijriYear: misri.year,
      hijriMonth: misri.month,
      hijriDay: misri.day,
      startTime: '07:30 PM',
      endTime: '09:30 PM',
      venueAddress: 'Saifee Mahal Jamaatkhana Hall, Mumbai',
      createdAt,
      guests: [
        {
          id: 'sample-guest-1',
          eventId,
          inviteToken: 'inv_shabbir01',
          name: 'Shabbir Bhai',
          phoneRaw: '+91 98201 11223',
          phoneNormalized: '+919820111223',
          channel: InviteChannel.PERSONAL_WHATSAPP,
          deliveryStatus: InviteDeliveryStatus.SENT,
          sentAt: createdAt,
          rsvpStatus: RsvpStatus.YES,
          respondedAt: createdAt,
          createdAt,
        },
        {
          id: 'sample-guest-2',
          eventId,
          inviteToken: 'inv_mufaddal02',
          name: 'Mufaddal Bhai',
          phoneRaw: '+91 98202 33445',
          phoneNormalized: '+919820233445',
          channel: InviteChannel.CARRIER_SMS,
          deliveryStatus: InviteDeliveryStatus.SENT,
          sentAt: createdAt,
          rsvpStatus: RsvpStatus.YES,
          respondedAt: createdAt,
          createdAt,
        },
        {
          id: 'sample-guest-3',
          eventId,
          inviteToken: 'inv_husain03',
          name: 'Husain Bhai',
          phoneRaw: '+91 98203 55667',
          phoneNormalized: '+919820355667',
          channel: InviteChannel.CARRIER_SMS,
          deliveryStatus: InviteDeliveryStatus.SENT,
          sentAt: createdAt,
          rsvpStatus: RsvpStatus.NO,
          respondedAt: createdAt,
          createdAt,
        },
        {
          id: 'sample-guest-4',
          eventId,
          inviteToken: 'inv_fatema04',
          name: 'Fatema Ben',
          phoneRaw: '+91 98204 77889',
          phoneNormalized: '+919820477889',
          channel: InviteChannel.SHARE_LINK,
          deliveryStatus: InviteDeliveryStatus.NOT_SENT,
          rsvpStatus: RsvpStatus.PENDING,
          createdAt,
        },
      ],
    });
  }

  private toEventItemFromFallback(rec: FallbackEventRecord): CommunityEventItem {
    const webBase = this.getWebBaseUrl();
    const guests: EventGuestItem[] = rec.guests.map((g) => ({
      id: g.id,
      eventId: g.eventId,
      inviteToken: g.inviteToken,
      name: g.name,
      phoneRaw: g.phoneRaw,
      phoneNormalized: g.phoneNormalized,
      channel: g.channel,
      deliveryStatus: g.deliveryStatus,
      sentAt: g.sentAt,
      openedAt: g.openedAt,
      rsvpStatus: g.rsvpStatus,
      respondedAt: g.respondedAt,
    }));

    return {
      id: rec.id,
      slug: rec.slug,
      hostName: rec.hostName,
      title: rec.title,
      occasionType: rec.occasionType,
      notes: rec.notes,
      customMessage: rec.customMessage,
      isoDate: rec.isoDate,
      gregorianFormatted: formatGregorianDisplayDate(rec.isoDate),
      hijriYear: rec.hijriYear,
      hijriMonth: rec.hijriMonth,
      hijriDay: rec.hijriDay,
      hijriFormatted: formatHijriDisplayDate(rec.isoDate),
      startTime: rec.startTime,
      endTime: rec.endTime,
      venueAddress: rec.venueAddress,
      googleMapsUrl: buildGoogleMapsSearchUrl(rec.venueAddress),
      rsvpUrl: buildEventRsvpUrl(webBase, rec.slug),
      stats: computeEventRsvpStats(guests),
      guests,
      createdAt: rec.createdAt,
    };
  }

  private mapPrismaEventToItem(row: {
    id: string;
    slug: string;
    hostName: string;
    title: string;
    occasionType: string;
    notes: string | null;
    customMessage: string | null;
    eventDate: Date;
    hijriYear: number;
    hijriMonth: number;
    hijriDay: number;
    startTime: string;
    endTime: string | null;
    venueAddress: string;
    createdAt: Date;
    guests: Array<{
      id: string;
      eventId: string;
      inviteToken: string;
      name: string;
      phoneRaw: string | null;
      phoneNormalized: string | null;
      channel: string;
      deliveryStatus: string;
      sentAt: Date | null;
      openedAt: Date | null;
      rsvpStatus: string;
      respondedAt: Date | null;
    }>;
  }): CommunityEventItem {
    const isoDate = row.eventDate.toISOString().split('T')[0];
    const webBase = this.getWebBaseUrl();
    const guests: EventGuestItem[] = row.guests.map((g) => ({
      id: g.id,
      eventId: g.eventId,
      inviteToken: g.inviteToken,
      name: g.name,
      phoneRaw: g.phoneRaw ?? undefined,
      phoneNormalized: g.phoneNormalized ?? undefined,
      channel: g.channel as InviteChannel,
      deliveryStatus: g.deliveryStatus as InviteDeliveryStatus,
      sentAt: g.sentAt ? g.sentAt.toISOString() : undefined,
      openedAt: g.openedAt ? g.openedAt.toISOString() : undefined,
      rsvpStatus: g.rsvpStatus as RsvpStatus,
      respondedAt: g.respondedAt ? g.respondedAt.toISOString() : undefined,
    }));

    return {
      id: row.id,
      slug: row.slug,
      hostName: row.hostName,
      title: row.title,
      occasionType: row.occasionType as EventOccasionType,
      notes: row.notes ?? undefined,
      customMessage: row.customMessage ?? undefined,
      isoDate,
      gregorianFormatted: formatGregorianDisplayDate(isoDate),
      hijriYear: row.hijriYear,
      hijriMonth: row.hijriMonth,
      hijriDay: row.hijriDay,
      hijriFormatted: formatHijriDisplayDate(isoDate),
      startTime: row.startTime,
      endTime: row.endTime ?? undefined,
      venueAddress: row.venueAddress,
      googleMapsUrl: buildGoogleMapsSearchUrl(row.venueAddress),
      rsvpUrl: buildEventRsvpUrl(webBase, row.slug),
      stats: computeEventRsvpStats(guests),
      guests,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async listEvents(): Promise<CommunityEventItem[]> {
    try {
      const rows = await this.prisma.client.communityEvent.findMany({
        orderBy: [{ eventDate: 'asc' }, { createdAt: 'desc' }],
        take: 50,
        include: {
          guests: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });
      return rows.map((r) => this.mapPrismaEventToItem(r));
    } catch (err) {
      this.logger.warn(`Events list using fallback mode: ${(err as Error).message}`);
      return this.fallbackEvents.map((e) => this.toEventItemFromFallback(e));
    }
  }

  async getEventById(id: string): Promise<CommunityEventItem> {
    try {
      const row = await this.prisma.client.communityEvent.findUnique({
        where: { id },
        include: {
          guests: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });
      if (!row) {
        throw new NotFoundException(`Event ${id} not found`);
      }
      return this.mapPrismaEventToItem(row);
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      const found = this.fallbackEvents.find((e) => e.id === id);
      if (!found) {
        throw new NotFoundException(`Event ${id} not found`);
      }
      return this.toEventItemFromFallback(found);
    }
  }

  private mapOccasionToCalendarTag(occasion: EventOccasionType): CalendarEventTag {
    switch (occasion) {
      case EventOccasionType.DAREES:
      case EventOccasionType.MAJLIS:
      case EventOccasionType.URUS:
        return CalendarEventTag.MAJLIS;
      case EventOccasionType.WEDDING:
        return CalendarEventTag.ANNIVERSARY;
      case EventOccasionType.MILAD:
        return CalendarEventTag.BIRTHDAY;
      default:
        return CalendarEventTag.CUSTOM;
    }
  }

  async createEvent(dto: CreateCommunityEventDto): Promise<CommunityEventItem> {
    const misri = gregorianToMisri(dto.isoDate);
    const slug = this.generateSlug(dto.occasionType);
    const defaultTemplate =
      dto.customMessage?.trim() || getDefaultInviteTemplate(dto.occasionType);

    let createdItem: CommunityEventItem;

    try {
      const created = await this.prisma.client.communityEvent.create({
        data: {
          slug,
          hostName: dto.hostName.trim(),
          title: dto.title.trim(),
          occasionType: dto.occasionType,
          notes: dto.notes?.trim() || null,
          customMessage: defaultTemplate,
          eventDate: new Date(`${dto.isoDate}T00:00:00.000Z`),
          hijriYear: misri.year,
          hijriMonth: misri.month,
          hijriDay: misri.day,
          startTime: dto.startTime.trim(),
          endTime: dto.endTime?.trim() || null,
          venueAddress: dto.venueAddress.trim(),
        },
        include: { guests: true },
      });
      createdItem = this.mapPrismaEventToItem(created);
    } catch (err) {
      this.logger.warn(`Creating event in fallback store: ${(err as Error).message}`);
      const fallback: FallbackEventRecord = {
        id: `evt-${randomBytes(6).toString('hex')}`,
        slug,
        hostName: dto.hostName.trim(),
        title: dto.title.trim(),
        occasionType: dto.occasionType,
        notes: dto.notes?.trim() || undefined,
        customMessage: defaultTemplate,
        isoDate: dto.isoDate,
        hijriYear: misri.year,
        hijriMonth: misri.month,
        hijriDay: misri.day,
        startTime: dto.startTime.trim(),
        endTime: dto.endTime?.trim() || undefined,
        venueAddress: dto.venueAddress.trim(),
        createdAt: new Date().toISOString(),
        guests: [],
      };
      this.fallbackEvents.unshift(fallback);
      createdItem = this.toEventItemFromFallback(fallback);
    }

    if (dto.syncToCalendar !== false) {
      try {
        await this.calendarService.createEvent({
          title: dto.title.trim(),
          location: dto.venueAddress.trim(),
          notes: dto.notes?.trim(),
          isoDate: dto.isoDate,
          startTime: dto.startTime.trim(),
          endTime: dto.endTime?.trim(),
          isAllDay: false,
          tag: this.mapOccasionToCalendarTag(dto.occasionType),
          anchor: CalendarAnchorType.GREGORIAN,
          recurrence: CalendarRecurrence.NONE,
        });
      } catch (calErr) {
        this.logger.warn(`Optional calendar sync skipped: ${(calErr as Error).message}`);
      }
    }

    return createdItem;
  }

  async updateEvent(
    id: string,
    dto: UpdateCommunityEventDto,
  ): Promise<CommunityEventItem> {
    const misri = dto.isoDate ? gregorianToMisri(dto.isoDate) : undefined;

    try {
      const updated = await this.prisma.client.communityEvent.update({
        where: { id },
        data: {
          ...(dto.hostName !== undefined ? { hostName: dto.hostName.trim() } : {}),
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.occasionType !== undefined ? { occasionType: dto.occasionType } : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
          ...(dto.customMessage !== undefined
            ? { customMessage: dto.customMessage.trim() || null }
            : {}),
          ...(dto.isoDate && misri
            ? {
                eventDate: new Date(`${dto.isoDate}T00:00:00.000Z`),
                hijriYear: misri.year,
                hijriMonth: misri.month,
                hijriDay: misri.day,
              }
            : {}),
          ...(dto.startTime !== undefined ? { startTime: dto.startTime.trim() } : {}),
          ...(dto.endTime !== undefined ? { endTime: dto.endTime.trim() || null } : {}),
          ...(dto.venueAddress !== undefined
            ? { venueAddress: dto.venueAddress.trim() }
            : {}),
        },
        include: {
          guests: { orderBy: { createdAt: 'asc' } },
        },
      });
      return this.mapPrismaEventToItem(updated);
    } catch {
      const rec = this.fallbackEvents.find((e) => e.id === id);
      if (!rec) {
        throw new NotFoundException(`Event ${id} not found`);
      }
      if (dto.hostName !== undefined) rec.hostName = dto.hostName.trim();
      if (dto.title !== undefined) rec.title = dto.title.trim();
      if (dto.occasionType !== undefined) rec.occasionType = dto.occasionType;
      if (dto.notes !== undefined) rec.notes = dto.notes.trim() || undefined;
      if (dto.customMessage !== undefined)
        rec.customMessage = dto.customMessage.trim() || undefined;
      if (dto.isoDate && misri) {
        rec.isoDate = dto.isoDate;
        rec.hijriYear = misri.year;
        rec.hijriMonth = misri.month;
        rec.hijriDay = misri.day;
      }
      if (dto.startTime !== undefined) rec.startTime = dto.startTime.trim();
      if (dto.endTime !== undefined) rec.endTime = dto.endTime.trim() || undefined;
      if (dto.venueAddress !== undefined) rec.venueAddress = dto.venueAddress.trim();

      return this.toEventItemFromFallback(rec);
    }
  }

  async deleteEvent(id: string): Promise<{ deleted: boolean }> {
    const fbIdx = this.fallbackEvents.findIndex((e) => e.id === id);
    if (fbIdx !== -1) {
      this.fallbackEvents.splice(fbIdx, 1);
    }
    try {
      await this.prisma.client.communityEvent.delete({ where: { id } });
    } catch {
      // Handled in fallback if DB offline or non-existent
    }
    return { deleted: true };
  }

  async importGuests(
    eventId: string,
    dto: BulkImportGuestsDto,
  ): Promise<CommunityEventItem> {
    if (!dto.guests || dto.guests.length === 0) {
      return this.getEventById(eventId);
    }

    try {
      await this.prisma.client.$transaction(async (tx) => {
        const exists = await tx.communityEvent.findUnique({
          where: { id: eventId },
          select: { id: true },
        });
        if (!exists) {
          throw new NotFoundException(`Event ${eventId} not found`);
        }

        for (const item of dto.guests) {
          const cleanName = item.name.trim();
          if (!cleanName) continue;
          const phoneNorm = normalizePhoneNumber(item.phone);

          if (phoneNorm) {
            await tx.eventGuest.upsert({
              where: {
                eventId_phoneNormalized: {
                  eventId,
                  phoneNormalized: phoneNorm,
                },
              },
              update: {
                name: cleanName,
                phoneRaw: item.phone?.trim() || phoneNorm,
              },
              create: {
                eventId,
                inviteToken: this.generateInviteToken(),
                name: cleanName,
                phoneRaw: item.phone?.trim() || phoneNorm,
                phoneNormalized: phoneNorm,
              },
            });
          } else {
            await tx.eventGuest.create({
              data: {
                eventId,
                inviteToken: this.generateInviteToken(),
                name: cleanName,
              },
            });
          }
        }
      });

      return this.getEventById(eventId);
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      const rec = this.fallbackEvents.find((e) => e.id === eventId);
      if (!rec) {
        throw new NotFoundException(`Event ${eventId} not found`);
      }

      for (const item of dto.guests) {
        const cleanName = item.name.trim();
        if (!cleanName) continue;
        const phoneNorm = normalizePhoneNumber(item.phone);
        const existing = phoneNorm
          ? rec.guests.find((g) => g.phoneNormalized === phoneNorm)
          : rec.guests.find(
              (g) => !g.phoneNormalized && g.name.toLowerCase() === cleanName.toLowerCase(),
            );

        if (existing) {
          existing.name = cleanName;
          if (item.phone) existing.phoneRaw = item.phone.trim();
        } else {
          rec.guests.push({
            id: `gst-${randomBytes(5).toString('hex')}`,
            eventId,
            inviteToken: this.generateInviteToken(),
            name: cleanName,
            phoneRaw: item.phone?.trim(),
            phoneNormalized: phoneNorm,
            channel: InviteChannel.SHARE_LINK,
            deliveryStatus: InviteDeliveryStatus.NOT_SENT,
            rsvpStatus: RsvpStatus.PENDING,
            createdAt: new Date().toISOString(),
          });
        }
      }

      return this.toEventItemFromFallback(rec);
    }
  }

  async dispatchInvites(
    eventId: string,
    dto: DispatchInvitesDto,
  ): Promise<DispatchInvitesResult> {
    if (dto.customMessage !== undefined) {
      await this.updateEvent(eventId, { customMessage: dto.customMessage });
    }

    const event = await this.getEventById(eventId);
    const webBase = this.getWebBaseUrl();
    const targetIdSet =
      dto.guestIds && dto.guestIds.length > 0 ? new Set(dto.guestIds) : null;

    const targetGuests = event.guests.filter((g) =>
      targetIdSet ? targetIdSet.has(g.id) : true,
    );

    const isCloudDispatch =
      !dto.markOnly &&
      (dto.channel === InviteChannel.CLOUD_SMS ||
        dto.channel === InviteChannel.CLOUD_WHATSAPP);

    let sentCount = 0;
    let failedCount = 0;
    let providerName = dto.markOnly ? 'on-device-carrier' : 'on-device-tracker';
    const nowIso = new Date().toISOString();

    for (const guest of targetGuests) {
      const toPhone = guest.phoneNormalized || guest.phoneRaw;
      let status: InviteDeliveryStatus = InviteDeliveryStatus.SENT;
      let externalId: string | undefined;

      if (isCloudDispatch) {
        if (!toPhone) {
          status = InviteDeliveryStatus.FAILED;
          failedCount += 1;
        } else {
          const personalRsvpUrl = buildEventRsvpUrl(
            webBase,
            event.slug,
            guest.inviteToken,
          );
          const renderedBody = renderEventInviteMessage({
            template: event.customMessage,
            occasionType: event.occasionType,
            hostName: event.hostName,
            title: event.title,
            isoDate: event.isoDate,
            startTime: event.startTime,
            endTime: event.endTime,
            venueAddress: event.venueAddress,
            rsvpUrl: personalRsvpUrl,
            guestName: guest.name,
          });

          const sendRes = await this.dispatcher.dispatchInvite(dto.channel, {
            toPhone,
            guestName: guest.name,
            messageBody: renderedBody,
            eventTitle: event.title,
            eventDateLabel: `${event.gregorianFormatted} · ${event.startTime}`,
            venueAddress: event.venueAddress,
            rsvpUrl: personalRsvpUrl,
          });

          providerName = sendRes.provider;
          externalId = sendRes.externalMessageId;
          if (sendRes.ok) {
            status = InviteDeliveryStatus.SENT;
            sentCount += 1;
          } else {
            status = InviteDeliveryStatus.FAILED;
            failedCount += 1;
          }
        }
      } else {
        sentCount += 1;
      }

      await this.persistGuestDispatchStatus(guest.id, eventId, {
        channel: dto.channel,
        deliveryStatus: status,
        externalMessageId: externalId,
        sentAtIso: status === InviteDeliveryStatus.SENT ? nowIso : undefined,
      });
    }

    const refreshed = await this.getEventById(eventId);
    return {
      eventId,
      channel: dto.channel,
      provider: providerName,
      totalProcessed: targetGuests.length,
      sentCount,
      failedCount,
      updatedGuests: refreshed.guests,
    };
  }

  private async persistGuestDispatchStatus(
    guestId: string,
    eventId: string,
    update: {
      channel: InviteChannel;
      deliveryStatus: InviteDeliveryStatus;
      externalMessageId?: string;
      sentAtIso?: string;
    },
  ): Promise<void> {
    try {
      await this.prisma.client.eventGuest.update({
        where: { id: guestId },
        data: {
          channel: update.channel,
          deliveryStatus: update.deliveryStatus,
          ...(update.externalMessageId
            ? { externalMessageId: update.externalMessageId }
            : {}),
          ...(update.sentAtIso ? { sentAt: new Date(update.sentAtIso) } : {}),
        },
      });
    } catch {
      const rec = this.fallbackEvents.find((e) => e.id === eventId);
      const guest = rec?.guests.find((g) => g.id === guestId);
      if (guest) {
        guest.channel = update.channel;
        guest.deliveryStatus = update.deliveryStatus;
        if (update.externalMessageId) guest.externalMessageId = update.externalMessageId;
        if (update.sentAtIso) guest.sentAt = update.sentAtIso;
      }
    }
  }

  async getPublicEventBySlug(
    slug: string,
    inviteToken?: string,
  ): Promise<PublicEventCardResponse> {
    let eventItem: CommunityEventItem | undefined;

    try {
      const row = await this.prisma.client.communityEvent.findUnique({
        where: { slug },
        include: { guests: true },
      });
      if (row) {
        eventItem = this.mapPrismaEventToItem(row);
      }
    } catch {
      const fb = this.fallbackEvents.find((e) => e.slug === slug);
      if (fb) {
        eventItem = this.toEventItemFromFallback(fb);
      }
    }

    if (!eventItem) {
      const fb = this.fallbackEvents.find((e) => e.slug === slug);
      if (fb) {
        eventItem = this.toEventItemFromFallback(fb);
      }
    }

    if (!eventItem) {
      throw new NotFoundException('Invitation not found or has been removed.');
    }

    let invitedGuest: PublicEventCardResponse['invitedGuest'];
    if (inviteToken) {
      const matched = eventItem.guests.find((g) => g.inviteToken === inviteToken);
      if (matched) {
        invitedGuest = {
          name: matched.name,
          rsvpStatus: matched.rsvpStatus,
          respondedAt: matched.respondedAt,
        };
        if (!matched.openedAt) {
          await this.markGuestOpened(matched.id, eventItem.id);
        }
      }
    }

    return {
      slug: eventItem.slug,
      hostName: eventItem.hostName,
      title: eventItem.title,
      occasionType: eventItem.occasionType,
      notes: eventItem.notes,
      isoDate: eventItem.isoDate,
      gregorianFormatted: eventItem.gregorianFormatted,
      hijriFormatted: eventItem.hijriFormatted,
      startTime: eventItem.startTime,
      endTime: eventItem.endTime,
      venueAddress: eventItem.venueAddress,
      googleMapsUrl: eventItem.googleMapsUrl,
      invitedGuest,
    };
  }

  private async markGuestOpened(guestId: string, eventId: string): Promise<void> {
    const now = new Date();
    try {
      await this.prisma.client.eventGuest.update({
        where: { id: guestId },
        data: { openedAt: now },
      });
    } catch {
      const rec = this.fallbackEvents.find((e) => e.id === eventId);
      const guest = rec?.guests.find((g) => g.id === guestId);
      if (guest && !guest.openedAt) {
        guest.openedAt = now.toISOString();
      }
    }
  }

  private enforceRsvpRateLimit(clientKey: string): void {
    const now = Date.now();
    const bucket = this.rsvpRateBuckets.get(clientKey);
    if (!bucket || now >= bucket.resetAtMs) {
      this.rsvpRateBuckets.set(clientKey, { count: 1, resetAtMs: now + 60_000 });
      return;
    }
    bucket.count += 1;
    if (bucket.count > 30) {
      throw new HttpException(
        'Too many RSVP attempts from this network. Please wait a minute and try again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async submitPublicRsvp(
    slug: string,
    dto: SubmitPublicRsvpDto,
    clientIp: string,
  ): Promise<{
    ok: boolean;
    guestName: string;
    status: RsvpStatus;
    respondedAt: string;
  }> {
    this.enforceRsvpRateLimit(`${clientIp}:${slug}`);
    const respondedAtDate = new Date();
    const respondedAtIso = respondedAtDate.toISOString();
    const phoneNorm = normalizePhoneNumber(dto.guestPhone);

    // Try Prisma first
    try {
      const eventRow = await this.prisma.client.communityEvent.findUnique({
        where: { slug },
        include: { guests: true },
      });

      if (eventRow) {
        if (dto.inviteToken) {
          const byToken = eventRow.guests.find(
            (g) => g.inviteToken === dto.inviteToken,
          );
          if (byToken) {
            const updated = await this.prisma.client.eventGuest.update({
              where: { id: byToken.id },
              data: {
                rsvpStatus: dto.status,
                respondedAt: respondedAtDate,
                openedAt: byToken.openedAt ?? respondedAtDate,
                ...(dto.guestName?.trim() ? { name: dto.guestName.trim() } : {}),
              },
            });
            return {
              ok: true,
              guestName: updated.name,
              status: updated.rsvpStatus as RsvpStatus,
              respondedAt: respondedAtIso,
            };
          }
        }

        const cleanName = dto.guestName?.trim();
        if (!cleanName) {
          throw new BadRequestException('Please enter your name to submit your RSVP.');
        }

        if (phoneNorm) {
          const upserted = await this.prisma.client.eventGuest.upsert({
            where: {
              eventId_phoneNormalized: {
                eventId: eventRow.id,
                phoneNormalized: phoneNorm,
              },
            },
            update: {
              name: cleanName,
              phoneRaw: dto.guestPhone?.trim() || phoneNorm,
              rsvpStatus: dto.status,
              respondedAt: respondedAtDate,
            },
            create: {
              eventId: eventRow.id,
              inviteToken: this.generateInviteToken(),
              name: cleanName,
              phoneRaw: dto.guestPhone?.trim() || phoneNorm,
              phoneNormalized: phoneNorm,
              channel: InviteChannel.SHARE_LINK,
              deliveryStatus: InviteDeliveryStatus.DELIVERED,
              rsvpStatus: dto.status,
              respondedAt: respondedAtDate,
            },
          });
          return {
            ok: true,
            guestName: upserted.name,
            status: upserted.rsvpStatus as RsvpStatus,
            respondedAt: respondedAtIso,
          };
        }

        const created = await this.prisma.client.eventGuest.create({
          data: {
            eventId: eventRow.id,
            inviteToken: this.generateInviteToken(),
            name: cleanName,
            channel: InviteChannel.SHARE_LINK,
            deliveryStatus: InviteDeliveryStatus.DELIVERED,
            rsvpStatus: dto.status,
            respondedAt: respondedAtDate,
          },
        });
        return {
          ok: true,
          guestName: created.name,
          status: created.rsvpStatus as RsvpStatus,
          respondedAt: respondedAtIso,
        };
      }
    } catch (err) {
      if (err instanceof BadRequestException || err instanceof HttpException) {
        throw err;
      }
      // Fall through to in-memory fallback store
    }

    const fbEvent = this.fallbackEvents.find((e) => e.slug === slug);
    if (!fbEvent) {
      throw new NotFoundException('Invitation not found.');
    }

    if (dto.inviteToken) {
      const byToken = fbEvent.guests.find((g) => g.inviteToken === dto.inviteToken);
      if (byToken) {
        byToken.rsvpStatus = dto.status;
        byToken.respondedAt = respondedAtIso;
        byToken.openedAt = byToken.openedAt || respondedAtIso;
        if (dto.guestName?.trim()) byToken.name = dto.guestName.trim();
        return {
          ok: true,
          guestName: byToken.name,
          status: byToken.rsvpStatus,
          respondedAt: respondedAtIso,
        };
      }
    }

    const cleanName = dto.guestName?.trim();
    if (!cleanName) {
      throw new BadRequestException('Please enter your name to submit your RSVP.');
    }

    const existing = phoneNorm
      ? fbEvent.guests.find((g) => g.phoneNormalized === phoneNorm)
      : fbEvent.guests.find(
          (g) => !g.phoneNormalized && g.name.toLowerCase() === cleanName.toLowerCase(),
        );

    if (existing) {
      existing.name = cleanName;
      existing.rsvpStatus = dto.status;
      existing.respondedAt = respondedAtIso;
      return {
        ok: true,
        guestName: existing.name,
        status: existing.rsvpStatus,
        respondedAt: respondedAtIso,
      };
    }

    const newGuest: FallbackGuestRecord = {
      id: `gst-${randomBytes(5).toString('hex')}`,
      eventId: fbEvent.id,
      inviteToken: this.generateInviteToken(),
      name: cleanName,
      phoneRaw: dto.guestPhone?.trim(),
      phoneNormalized: phoneNorm,
      channel: InviteChannel.SHARE_LINK,
      deliveryStatus: InviteDeliveryStatus.DELIVERED,
      rsvpStatus: dto.status,
      respondedAt: respondedAtIso,
      createdAt: respondedAtIso,
    };
    fbEvent.guests.push(newGuest);

    return {
      ok: true,
      guestName: newGuest.name,
      status: newGuest.rsvpStatus,
      respondedAt: respondedAtIso,
    };
  }

  async generateEventIcs(slug: string): Promise<{ filename: string; content: string }> {
    const card = await this.getPublicEventBySlug(slug);
    const compactDate = card.isoDate.replace(/-/g, '');
    const parts = parseIsoDate(card.isoDate);
    const nextIso = jdnToGregorian(
      gregorianToJdn(parts.year, parts.month, parts.day) + 1,
    ).isoDate.replace(/-/g, '');
    const dtStamp = new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');

    const escapeIcs = (val: string) =>
      val.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

    const descLines = [
      `Hosted by ${card.hostName}`,
      `Date: ${card.gregorianFormatted} (${card.hijriFormatted})`,
      `Time: ${card.endTime ? `${card.startTime} - ${card.endTime}` : card.startTime}`,
      card.notes ? `Notes: ${card.notes}` : '',
      `Map: ${card.googleMapsUrl}`,
    ].filter(Boolean);

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Bohra Sphere//Community Events//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${card.slug}@bohrasphere.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${compactDate}`,
      `DTEND;VALUE=DATE:${nextIso}`,
      `SUMMARY:${escapeIcs(`${card.title} (${card.startTime})`)}`,
      `LOCATION:${escapeIcs(card.venueAddress)}`,
      `DESCRIPTION:${escapeIcs(descLines.join('\n'))}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    return {
      filename: `${card.slug}.ics`,
      content: ics,
    };
  }
}
