import { ApiException } from '../../../shared/presentation/filters/api-exception.js';

export function parseIfMatchVersion(header?: string): number | undefined {
  if (header === undefined) return undefined;
  const cleaned = header.trim().replace(/^W\//, '').replace(/^"|"$/g, '');
  const version = Number(cleaned);
  if (cleaned === '' || !Number.isInteger(version) || version < 0) {
    throw new ApiException(
      400,
      'VALIDATION_FAILED',
      'Invalid If-Match header',
      [{ field: 'If-Match', code: 'INVALID_FORMAT' }],
    );
  }
  return version;
}
