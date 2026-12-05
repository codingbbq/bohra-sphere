import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InviteChannel } from '@bohra-sphere/shared-types';

export interface OutboundInvitePayload {
  toPhone: string;
  guestName: string;
  messageBody: string;
  eventTitle: string;
  eventDateLabel: string;
  venueAddress: string;
  rsvpUrl: string;
}

export interface ProviderSendResult {
  ok: boolean;
  provider: string;
  externalMessageId?: string;
  errorMessage?: string;
}

@Injectable()
export class InvitationDispatcherService {
  private readonly logger = new Logger(InvitationDispatcherService.name);

  constructor(private readonly config: ConfigService) {}

  async dispatchInvite(
    channel: InviteChannel,
    payload: OutboundInvitePayload,
  ): Promise<ProviderSendResult> {
    if (channel === InviteChannel.CLOUD_SMS) {
      return this.sendViaCloudSms(payload);
    }
    if (channel === InviteChannel.CLOUD_WHATSAPP) {
      return this.sendViaCloudWhatsApp(payload);
    }
    return {
      ok: true,
      provider: 'on-device-tracker',
      externalMessageId: `device_${Date.now()}`,
    };
  }

  private async sendViaCloudSms(
    payload: OutboundInvitePayload,
  ): Promise<ProviderSendResult> {
    const sid = this.config.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.config.get<string>('TWILIO_AUTH_TOKEN');
    const fromNumber = this.config.get<string>('TWILIO_FROM_NUMBER');

    if (!sid || !authToken || !fromNumber) {
      this.logger.log(
        `[Mock Cloud SMS -> ${payload.toPhone} (${payload.guestName})] ${payload.eventTitle} | RSVP: ${payload.rsvpUrl}`,
      );
      return {
        ok: true,
        provider: 'mock-sms-dev (configure TWILIO_* in .env for live carrier gateway)',
        externalMessageId: `sim_sms_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      };
    }

    try {
      const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
      const authHeader = Buffer.from(`${sid}:${authToken}`).toString('base64');
      const form = new URLSearchParams({
        To: payload.toPhone.startsWith('+') ? payload.toPhone : `+${payload.toPhone}`,
        From: fromNumber,
        Body: payload.messageBody,
      });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });

      const data = (await response.json()) as { sid?: string; message?: string };
      if (!response.ok) {
        return {
          ok: false,
          provider: 'twilio-sms',
          errorMessage: data.message || `Twilio HTTP ${response.status}`,
        };
      }

      return {
        ok: true,
        provider: 'twilio-sms',
        externalMessageId: data.sid,
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'twilio-sms',
        errorMessage: (err as Error).message,
      };
    }
  }

  private async sendViaCloudWhatsApp(
    payload: OutboundInvitePayload,
  ): Promise<ProviderSendResult> {
    const accessToken = this.config.get<string>('WHATSAPP_ACCESS_TOKEN');
    const phoneNumberId = this.config.get<string>('WHATSAPP_PHONE_NUMBER_ID');
    const templateName = this.config.get<string>('WHATSAPP_INVITE_TEMPLATE');

    if (!accessToken || !phoneNumberId) {
      this.logger.log(
        `[Mock WhatsApp Cloud API -> ${payload.toPhone} (${payload.guestName})] ${payload.eventTitle} | RSVP: ${payload.rsvpUrl}`,
      );
      return {
        ok: true,
        provider:
          'mock-whatsapp-dev (configure WHATSAPP_* in .env for Meta Cloud API)',
        externalMessageId: `sim_wa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      };
    }

    try {
      const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`;
      const cleanPhone = payload.toPhone.replace(/\D/g, '');

      const requestBody = templateName
        ? {
            messaging_product: 'whatsapp',
            to: cleanPhone,
            type: 'template',
            template: {
              name: templateName,
              language: { code: 'en' },
              components: [
                {
                  type: 'body',
                  parameters: [
                    { type: 'text', text: payload.guestName },
                    { type: 'text', text: payload.eventTitle },
                    { type: 'text', text: payload.eventDateLabel },
                    { type: 'text', text: payload.venueAddress },
                    { type: 'text', text: payload.rsvpUrl },
                  ],
                },
              ],
            },
          }
        : {
            messaging_product: 'whatsapp',
            to: cleanPhone,
            type: 'text',
            text: {
              preview_url: true,
              body: payload.messageBody,
            },
          };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = (await response.json()) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string };
      };

      if (!response.ok) {
        return {
          ok: false,
          provider: 'meta-whatsapp-cloud',
          errorMessage: data.error?.message || `Meta Graph HTTP ${response.status}`,
        };
      }

      return {
        ok: true,
        provider: 'meta-whatsapp-cloud',
        externalMessageId: data.messages?.[0]?.id,
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'meta-whatsapp-cloud',
        errorMessage: (err as Error).message,
      };
    }
  }
}
