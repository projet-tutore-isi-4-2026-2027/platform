import { HttpException } from '@nestjs/common';

export type FieldErrorCode =
  | 'REQUIRED'
  | 'INVALID_FORMAT'
  | 'TOO_SHORT'
  | 'TOO_LONG'
  | 'OUT_OF_RANGE'
  | 'INVALID_VALUE';

// Une erreur sur un champ précis (spécification 10 : codes de champ)
export interface FieldError {
  field: string;
  code: FieldErrorCode;
  message?: string;
}

// À lancer dans le code métier : throw new ApiException(409, 'ACCOUNTS_VERSION_CONFLICT', '...')
export class ApiException extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    detail: string,
    readonly errors: FieldError[] = [],
  ) {
    super({ code, message: detail }, status);
  }
}
