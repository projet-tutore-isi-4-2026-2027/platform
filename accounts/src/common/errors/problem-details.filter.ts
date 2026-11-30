import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiException, FieldError } from './api-exception.js';

// Codes génériques pour les erreurs HTTP qui n'ont pas de code métier (route inconnue, etc.)
const GENERIC_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  404: 'NOT_FOUND',
  405: 'METHOD_NOT_ALLOWED',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
};

// Erreurs réseau qui signifient « la base ou un service est injoignable »
const UNAVAILABLE_ERRORS = ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', '57P01'];

interface NormalizedError {
  status: number;
  code: string;
  detail: string;
  errors: FieldError[];
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const { status, code, detail, errors } = this.normalize(exception);

    const body = {
      type: `https://lightway.cm/errors/${code.toLowerCase().replace(/_/g, '-')}`,
      title: code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, ' '),
      status,
      code,
      detail,
      instance: request.originalUrl.split('?')[0],
      correlationId: request.headers['x-correlation-id'],
      timestamp: new Date().toISOString(),
      errors,
    };

    response.status(status).type('application/problem+json').json(body);
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof ApiException) {
      return {
        status: exception.getStatus(),
        code: exception.code,
        detail: exception.message,
        errors: exception.errors,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      // Les gardes de l'étape 3 lancent { code, message }
      if (typeof body === 'object' && body !== null && typeof (body as any).code === 'string') {
        const { code, message } = body as { code: string; message?: string };
        return { status, code, detail: message ?? exception.message, errors: [] };
      }
      const code = GENERIC_CODES[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST');
      return { status, code, detail: exception.message, errors: [] };
    }

    const errorCode = (exception as { code?: string } | null)?.code;
    if (errorCode && UNAVAILABLE_ERRORS.includes(errorCode)) {
      this.logger.error(`Dépendance injoignable : ${errorCode}`);
      return { status: 503, code: 'SERVICE_UNAVAILABLE', detail: 'A required service is unavailable', errors: [] };
    }

    // Erreur inattendue : on journalise le détail côté serveur, mais on ne l'envoie jamais au client
    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    return { status: 500, code: 'INTERNAL_ERROR', detail: 'An unexpected error occurred', errors: [] };
  }
}