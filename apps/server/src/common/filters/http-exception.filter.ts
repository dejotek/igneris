import { STATUS_CODES } from 'node:http';
import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { ApiProblemDetails } from '@igneris/contracts';
import { ApiException } from '../exceptions/api.exception.js';

const HTTP_MESSAGES: Record<number, string> = {
  400: 'Nieprawidłowe żądanie.',
  401: 'Wymagane uwierzytelnienie.',
  403: 'Brak wymaganych uprawnień.',
  404: 'Nie znaleziono zasobu.',
  405: 'Niedozwolona metoda żądania.',
  409: 'Wystąpił konflikt danych.',
  413: 'Przekroczono dopuszczalny rozmiar żądania.',
  415: 'Nieobsługiwany format danych.',
  422: 'Nie można przetworzyć danych.',
  429: 'Przekroczono limit żądań.',
  500: 'Wystąpił wewnętrzny błąd serwera.',
  503: 'Usługa jest chwilowo niedostępna.',
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const response = host.switchToHttp().getResponse();

    if (httpAdapter.isHeadersSent(response)) {
      httpAdapter.end(response);
      return;
    }

    const status = this.resolveStatus(exception);

    const problem: ApiProblemDetails =
      exception instanceof ApiException
        ? exception.body
        : {
            type: 'about:blank',
            title: STATUS_CODES[status] ?? 'HTTP Error',
            status,
            code: HttpStatus[status] ?? `HTTP_${status}`,
            detail:
              HTTP_MESSAGES[status] ?? 'Wystąpił błąd podczas obsługi żądania.',
          };

    if (status >= 500) {
      this.logger.error(`HTTP exception: ${status} (${problem.code})`);
    }

    httpAdapter.setHeader(response, 'Content-Type', 'application/problem+json');

    httpAdapter.reply(response, problem, status);
  }

  private resolveStatus(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }

    if (
      exception instanceof Error &&
      'statusCode' in exception &&
      typeof exception.statusCode === 'number' &&
      Number.isInteger(exception.statusCode) &&
      exception.statusCode >= 400 &&
      exception.statusCode <= 599
    ) {
      return exception.statusCode;
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}
