import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  CreateCommunityEventDto,
  UpdateCommunityEventDto,
} from './dto/create-community-event.dto';
import {
  BulkImportGuestsDto,
  DispatchInvitesDto,
  SubmitPublicRsvpDto,
} from './dto/guests-and-rsvp.dto';
import { EventsService } from './events.service';

@ApiTags('Events & Invitations')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ApiOperation({
    summary: 'List hosted events with live Yes / No / Pending RSVP counts',
  })
  @ApiOkResponse({ description: 'List of hosted events and guest statuses' })
  listEvents() {
    return this.eventsService.listEvents();
  }

  @Post()
  @ApiOperation({
    summary:
      'Create a new event (Darees/Theris, Majlis, Wedding, Milad, Urus, Gathering)',
  })
  @ApiCreatedResponse({ description: 'Created event with shareable RSVP slug & map link' })
  createEvent(@Body() dto: CreateCommunityEventDto) {
    return this.eventsService.createEvent(dto);
  }

  // Static 'public/*' routes placed before ':id' parameter routes
  @Get('public/:slug')
  @ApiOperation({
    summary: 'Fetch public invitation card details by slug (no login required)',
  })
  @ApiQuery({
    name: 't',
    required: false,
    description: 'Optional personalized inviteToken for 1-tap guest identification',
  })
  @ApiOkResponse({ description: 'Public event details and Google Maps search URL' })
  getPublicCard(@Param('slug') slug: string, @Query('t') inviteToken?: string) {
    return this.eventsService.getPublicEventBySlug(slug, inviteToken);
  }

  @Post('public/:slug/rsvp')
  @ApiOperation({
    summary: 'Submit Yes or No RSVP for an event via personalized or shared link',
  })
  @ApiOkResponse({ description: 'Recorded Yes/No RSVP status' })
  submitPublicRsvp(
    @Param('slug') slug: string,
    @Body() dto: SubmitPublicRsvpDto,
    @Req() req: FastifyRequest,
  ) {
    const clientIp = req.ip || 'unknown';
    return this.eventsService.submitPublicRsvp(slug, dto, clientIp);
  }

  @Get('public/:slug/ics')
  @ApiOperation({ summary: 'Download .ics calendar invite file for native phone calendars' })
  async downloadIcs(@Param('slug') slug: string, @Res() reply: FastifyReply) {
    const { filename, content } = await this.eventsService.generateEventIcs(slug);
    reply
      .header('Content-Type', 'text/calendar; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${filename}"`)
      .send(content);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single hosted event details and guest list' })
  @ApiOkResponse({ description: 'Hosted event details' })
  getEvent(@Param('id') id: string) {
    return this.eventsService.getEventById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update event details or custom invitation message template' })
  @ApiOkResponse({ description: 'Updated event' })
  updateEvent(@Param('id') id: string, @Body() dto: UpdateCommunityEventDto) {
    return this.eventsService.updateEvent(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a hosted event' })
  @ApiOkResponse({ description: 'Event deleted' })
  deleteEvent(@Param('id') id: string) {
    return this.eventsService.deleteEvent(id);
  }

  @Post(':id/guests')
  @ApiOperation({
    summary: 'Bulk import or upsert contacts onto an event guest list',
  })
  @ApiOkResponse({ description: 'Updated event with generated per-guest inviteTokens' })
  importGuests(@Param('id') id: string, @Body() dto: BulkImportGuestsDto) {
    return this.eventsService.importGuests(id, dto);
  }

  @Post(':id/send')
  @ApiOperation({
    summary:
      'Dispatch invitations via Cloud SMS / WhatsApp APIs, or log on-device Carrier SMS / WhatsApp sends',
  })
  @ApiOkResponse({ description: 'Dispatch summary and updated guest delivery statuses' })
  dispatchInvites(@Param('id') id: string, @Body() dto: DispatchInvitesDto) {
    return this.eventsService.dispatchInvites(id, dto);
  }
}
