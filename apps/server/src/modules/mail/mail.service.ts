import { Injectable, Logger } from '@nestjs/common';
import type { OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface SendEmailVerificationCodeInput {
  to: string;
  code: string;
  expiresInMinutes: number;
}

export interface SendPasswordResetCodeInput {
  to: string;
  code: string;
  expiresInMinutes: number;
}

export interface SendPasswordChangedNotificationInput {
  to: string;
}

const SMTP_CONNECTION_TIMEOUT_MS = 5_000;
const SMTP_GREETING_TIMEOUT_MS = 5_000;
const SMTP_SOCKET_TIMEOUT_MS = 10_000;

@Injectable()
export class MailService implements OnModuleDestroy {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly fromAddress: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.getOrThrow<string>('SMTP_HOST');
    const port = this.configService.getOrThrow<number>('SMTP_PORT');
    const secure = this.configService.getOrThrow<boolean>('SMTP_SECURE');
    const requireTLS =
      this.configService.getOrThrow<boolean>('SMTP_REQUIRE_TLS');
    const user = this.configService.get<string | undefined>('SMTP_USER');
    const pass = this.configService.get<string | undefined>('SMTP_PASSWORD');
    this.fromAddress = this.configService.getOrThrow<string>('SMTP_FROM');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      requireTLS,
      ...(user && pass ? { auth: { user, pass } } : {}),
      connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
      greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
      socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
    });
  }

  async sendEmailVerificationCode(
    input: SendEmailVerificationCodeInput,
  ): Promise<void> {
    const text = [
      'Witaj,',
      '',
      `Twój jednorazowy kod potwierdzenia adresu e-mail w aplikacji Igneris to: ${input.code}`,
      '',
      `Kod jest ważny przez ${input.expiresInMinutes} minut i może zostać użyty tylko raz.`,
      '',
      'Jeżeli nie prosiłeś o utworzenie konta ani o ten kod, zignoruj tę wiadomość.',
    ].join('\n');

    await this.sendPlainTextEmail(
      input.to,
      'Igneris — kod potwierdzenia adresu e-mail',
      text,
    );
  }

  async sendPasswordResetCode(
    input: SendPasswordResetCodeInput,
  ): Promise<void> {
    const text = [
      'Witaj,',
      '',
      `Twój jednorazowy kod resetowania hasła w aplikacji Igneris to: ${input.code}`,
      '',
      `Kod jest ważny przez ${input.expiresInMinutes} minut i może zostać użyty tylko raz.`,
      '',
      'Jeżeli nie prosiłeś o reset hasła, zignoruj tę wiadomość.',
    ].join('\n');

    await this.sendPlainTextEmail(
      input.to,
      'Igneris — kod resetowania hasła',
      text,
    );
  }

  async sendPasswordChangedNotification(
    input: SendPasswordChangedNotificationInput,
  ): Promise<void> {
    const text = [
      'Witaj,',
      '',
      'Hasło do Twojego konta w aplikacji Igneris zostało zmienione.',
      'Wszystkie dotychczasowe sesje zostały zakończone — wymagane jest ponowne zalogowanie.',
      '',
      'Jeżeli to nie Ty dokonałeś tej zmiany, niezwłocznie skontaktuj się z administratorem jednostki.',
    ].join('\n');

    await this.sendPlainTextEmail(
      input.to,
      'Igneris — hasło zostało zmienione',
      text,
    );
  }

  private async sendPlainTextEmail(
    to: string,
    subject: string,
    text: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.fromAddress,
        to,
        subject,
        text,
      });
    } catch {
      this.logger.error('Failed to deliver email via SMTP');
      throw new Error('SMTP delivery failed');
    }
  }

  onModuleDestroy(): void {
    this.transporter.close();
  }
}
