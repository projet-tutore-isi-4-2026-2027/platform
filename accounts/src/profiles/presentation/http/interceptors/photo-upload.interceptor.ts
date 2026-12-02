import {
  CallHandler,
  ExecutionContext,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Observable } from 'rxjs';
import { ApiException } from '../../../../shared/presentation/filters/api-exception.js';

// Plafond technique pour protéger la mémoire du serveur ; la vraie limite (PHOTO_MAX_BYTES) est contrôlée dans le service
const HARD_LIMIT_BYTES = 25 * 1024 * 1024;

const BaseUploadInterceptor = FileInterceptor('file', {
  limits: { fileSize: HARD_LIMIT_BYTES, files: 1 },
});

@Injectable()
export class PhotoUploadInterceptor extends BaseUploadInterceptor {
  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    try {
      return await super.intercept(context, next);
    } catch (error) {
      // Le fichier dépasse le plafond technique : même erreur que la limite normale
      if (error instanceof PayloadTooLargeException) {
        throw new ApiException(
          413,
          'ACCOUNTS_PHOTO_TOO_LARGE',
          'The photo is too large',
        );
      }
      throw error;
    }
  }
}
