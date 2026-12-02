import { ParseUUIDPipe } from '@nestjs/common';
import { ApiException } from '../../../shared/presentation/filters/api-exception.js';

export function accountIdPipe(): ParseUUIDPipe {
  return new ParseUUIDPipe({
    exceptionFactory: () =>
      new ApiException(400, 'VALIDATION_FAILED', 'Invalid account id', [
        { field: 'id', code: 'INVALID_FORMAT' },
      ]),
  });
}
