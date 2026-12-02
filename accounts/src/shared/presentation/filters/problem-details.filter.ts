import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  AggregateNotFound,
  BusinessRuleViolation,
  ConcurrencyConflict,
} from '../../domain/domain.exception.js';
import { ApiException, FieldError } from './api-exception.js';

// Codes génériques pour les erreurs HTTP qui n'ont pas de code métier (route inconnue, etc.)
const GENERIC_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  404: 'NOT_FOUND',
  405: 'METHOD_NOT_ALLOWED',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  422: 'UNPROCESSABLE_ENTITY',
};

// Erreurs réseau qui signifient « la base ou un service est injoignable »
const UNAVAILABLE_ERRORS = ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', '57P01'];

interface NormalizedError {
  status: number;
  code: string;
  detail: string;
  errors: FieldError[];
}

interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: string;
  detail: string;
  instance: string;
  correlationId: string | null;
  timestamp: string;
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

    const body: ProblemDetails = {
      type: `https://lightway.cm/errors/${code.toLowerCase().replace(/_/g, '-')}`,
      title: code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, ' '),
      status,
      code,
      detail,
      instance: request.originalUrl.split('?')[0],
      correlationId: request.get('x-correlation-id') || null,
      timestamp: new Date().toISOString(),
      errors: errors.map((error) => ({
        field: error.field,
        code: error.code,
        message: error.message ?? error.code,
      })),
    };

    response.status(status).type('application/problem+json').json(body);
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof AggregateNotFound) {
      return {
        status: 404,
        code: 'ACCOUNTS_NOT_FOUND',
        detail: exception.message,
        errors: [],
      };
    }

    if (exception instanceof ConcurrencyConflict) {
      return {
        status: 409,
        code: 'ACCOUNTS_VERSION_CONFLICT',
        detail: exception.message,
        errors: [],
      };
    }

    if (exception instanceof BusinessRuleViolation) {
      return {
        status: 422,
        code: 'ACCOUNTS_NOT_MODIFIABLE',
        detail: exception.message,
        errors: [],
      };
    }

    if (exception instanceof ApiException) {
      return {
        status: exception.getStatus(),
        code: this.normalizeBusinessCode(exception.code),
        detail: exception.message,
        errors: exception.errors,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (status >= 500) {
        return {
          status: 500,
          code: 'INTERNAL_ERROR',
          detail: 'An unexpected error occurred',
          errors: [],
        };
      }

      const body = exception.getResponse();
      // Les gardes de l'étape 3 lancent { code, message }
      if (
        typeof body === 'object' &&
        body !== null &&
        'code' in body &&
        typeof body.code === 'string'
      ) {
        return {
          status,
          code: this.normalizeHttpCode(body.code),
          detail:
            'message' in body && typeof body.message === 'string'
              ? body.message
              : exception.message,
          errors: [],
        };
      }
      const code = GENERIC_CODES[status] ?? 'BAD_REQUEST';
      return { status, code, detail: exception.message, errors: [] };
    }

    const errorCode = (exception as { code?: string } | null)?.code;
    if (errorCode && UNAVAILABLE_ERRORS.includes(errorCode)) {
      this.logger.error(`Dépendance injoignable : ${errorCode}`);
      return {
        status: 503,
        code: 'SERVICE_UNAVAILABLE',
        detail: 'A required service is unavailable',
        errors: [],
      };
    }

    // Erreur inattendue : on journalise le détail côté serveur, mais on ne l'envoie jamais au client
    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );
    return {
      status: 500,
      code: 'INTERNAL_ERROR',
      detail: 'An unexpected error occurred',
      errors: [],
    };
  }

  private normalizeBusinessCode(code: string): string {
    const normalized = code.trim().toUpperCase();
    if (
      normalized === 'VALIDATION_FAILED' ||
      normalized === 'SERVICE_UNAVAILABLE' ||
      normalized.startsWith('AUTH_')
    ) {
      return normalized;
    }

    const suffix = normalized.startsWith('ACCOUNT_')
      ? normalized.slice('ACCOUNT_'.length)
      : normalized.startsWith('ACCOUNTS_')
        ? normalized.slice('ACCOUNTS_'.length)
        : normalized;
    return `ACCOUNTS_${suffix}`;
  }

  private normalizeHttpCode(code: string): string {
    const normalized = code.trim().toUpperCase();
    if (normalized.startsWith('ACCOUNT_')) {
      return `ACCOUNTS_${normalized.slice('ACCOUNT_'.length)}`;
    }
    return normalized;
  }
}
