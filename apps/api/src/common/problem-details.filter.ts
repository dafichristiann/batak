import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { ProblemDetails } from '@tanah-batak/shared';

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let title = 'Internal Server Error';
    let detail = 'Terjadi kesalahan pada server.';
    let code = 'internal_error';
    let errors: Record<string, string[]> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        detail = res;
        title = res;
      } else if (typeof res === 'object' && res !== null) {
        const obj = res as Record<string, unknown>;
        title = (obj.title as string) || (obj.error as string) || exception.message;
        detail = (obj.detail as string) || (obj.message as string) || exception.message;
        code = (obj.code as string) || `http_${status}`;
        if (obj.errors && typeof obj.errors === 'object') {
          errors = obj.errors as Record<string, string[]>;
        }
      }
    } else if (exception instanceof Error) {
      if (process.env.NODE_ENV !== 'production') {
        detail = exception.message;
      }
    }

    const body: ProblemDetails = {
      type: `https://tanahbatak.id/problems/${code}`,
      title,
      status,
      detail,
      instance: request?.url,
      code,
      ...(errors ? { errors } : {}),
    };

    response.header('Content-Type', 'application/problem+json').status(status).send(body);
  }
}
