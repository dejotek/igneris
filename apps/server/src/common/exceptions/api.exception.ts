import { HttpException } from '@nestjs/common';
import type { ApiProblemDetails } from '@igneris/contracts';

type ApiExceptionOptions = Pick<
  ApiProblemDetails,
  'code' | 'title' | 'detail' | 'fieldErrors'
>;

export class ApiException extends HttpException {
  public readonly body: ApiProblemDetails;

  constructor(status: number, options: ApiExceptionOptions) {
    const body: ApiProblemDetails = {
      ...options,
      type: `urn:igneris:problem:${options.code
        .toLowerCase()
        .replaceAll('_', '-')}`,
      status,
    };

    super(body, status);

    this.body = body;
  }
}
