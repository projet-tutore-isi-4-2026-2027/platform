import { ValidationError } from 'class-validator';
import { ApiException, FieldError, FieldErrorCode } from './api-exception.js';

// Traduit le nom d'une règle de class-validator en code de champ de la spécification
const CONSTRAINT_TO_CODE: Record<string, FieldErrorCode> = {
  isDefined: 'REQUIRED',
  isNotEmpty: 'REQUIRED',
  minLength: 'TOO_SHORT',
  maxLength: 'TOO_LONG',
  min: 'OUT_OF_RANGE',
  max: 'OUT_OF_RANGE',
  isIn: 'INVALID_VALUE',
  isEnum: 'INVALID_VALUE',
  whitelistValidation: 'INVALID_VALUE', // champ inconnu envoyé par le client
};

function flatten(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = Object.entries(error.constraints ?? {}).map(([rule, message]) => ({
      field,
      code: CONSTRAINT_TO_CODE[rule] ?? 'INVALID_FORMAT',
      message,
    }));
    return [...own, ...flatten(error.children ?? [], field)];
  });
}

// Branché sur le ValidationPipe dans main.ts
export function validationExceptionFactory(errors: ValidationError[]): ApiException {
  return new ApiException(400, 'VALIDATION_FAILED', 'Request validation failed', flatten(errors));
}