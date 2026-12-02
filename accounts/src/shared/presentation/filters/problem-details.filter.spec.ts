import { ArgumentsHost, HttpException, Logger } from '@nestjs/common';
import {
  AggregateNotFound,
  BusinessRuleViolation,
  ConcurrencyConflict,
} from '../../domain/domain.exception.js';
import { ApiException } from './api-exception.js';
import { ProblemDetailsFilter } from './problem-details.filter.js';

function catchProblem(exception: unknown) {
  const result = {
    status: 0,
    contentType: '',
    body: {} as Record<string, unknown>,
  };
  const response = {
    status(status: number) {
      result.status = status;
      return this;
    },
    type(contentType: string) {
      result.contentType = contentType;
      return this;
    },
    json(body: Record<string, unknown>) {
      result.body = body;
      return this;
    },
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({
        originalUrl: '/accounts/account-id?include=photos',
        get: () => 'correlation-123',
      }),
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  new ProblemDetailsFilter().catch(exception, host);
  return result;
}

describe('ProblemDetailsFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [new AggregateNotFound('missing'), 404, 'ACCOUNTS_NOT_FOUND'],
    [new ConcurrencyConflict('conflict'), 409, 'ACCOUNTS_VERSION_CONFLICT'],
    [
      new BusinessRuleViolation('not modifiable'),
      422,
      'ACCOUNTS_NOT_MODIFIABLE',
    ],
  ])(
    'maps domain exceptions to standard statuses',
    (exception, status, code) => {
      const result = catchProblem(exception);

      expect(result.status).toBe(status);
      expect(result.body.code).toBe(code);
    },
  );

  it('returns exactly nine Problem Details fields and normalized field errors', () => {
    const result = catchProblem(
      new ApiException(400, 'VALIDATION_FAILED', 'Invalid request', [
        { field: 'email', code: 'INVALID_FORMAT' },
      ]),
    );

    expect(result.contentType).toBe('application/problem+json');
    expect(Object.keys(result.body)).toEqual([
      'type',
      'title',
      'status',
      'code',
      'detail',
      'instance',
      'correlationId',
      'timestamp',
      'errors',
    ]);
    expect(result.body.errors).toEqual([
      {
        field: 'email',
        code: 'INVALID_FORMAT',
        message: 'INVALID_FORMAT',
      },
    ]);
    expect(result.body.instance).toBe('/accounts/account-id');
  });

  it('does not expose internal stack traces', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const result = catchProblem(
      new Error('database password should stay private'),
    );

    expect(result.status).toBe(500);
    expect(result.body.detail).toBe('An unexpected error occurred');
    expect(result.body.detail).not.toContain('password');
  });

  it('normalizes account codes and preserves standard validation codes', () => {
    expect(
      catchProblem(new ApiException(404, 'ACCOUNT_NOT_FOUND', 'Missing')).body
        .code,
    ).toBe('ACCOUNTS_NOT_FOUND');
    expect(catchProblem(new HttpException('Bad request', 400)).body.code).toBe(
      'BAD_REQUEST',
    );
    expect(
      catchProblem(new HttpException('private internal detail', 500)).body
        .detail,
    ).toBe('An unexpected error occurred');
  });
});
