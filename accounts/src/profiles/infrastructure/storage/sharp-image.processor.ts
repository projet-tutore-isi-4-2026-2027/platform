import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import { ApiException } from '../../../shared/presentation/filters/api-exception.js';
import { ImageProcessor } from '../../application/ports/image-processor.port.js';

const ACCEPTED_FORMATS = ['jpeg', 'png', 'webp'];

@Injectable()
export class SharpImageProcessor extends ImageProcessor {
  private readonly size: number;

  constructor(config: ConfigService) {
    super();
    this.size = Number(config.get<string>('PHOTO_SIZE_PIXELS', '512'));
  }

  async toAvatar(input: Buffer): Promise<Buffer> {
    // 1. Le format est lu dans le CONTENU du fichier, pas dans son extension ni dans le type annoncé par le client
    let format: string | undefined;
    try {
      format = (await sharp(input).metadata()).format;
    } catch {
      throw this.unsupported();
    }
    if (!format || !ACCEPTED_FORMATS.includes(format)) throw this.unsupported();

    // 2. Redresser selon l'orientation EXIF, recadrer au carré, redimensionner, convertir en JPEG
    try {
      return await sharp(input)
        .rotate()
        .resize(this.size, this.size, { fit: 'cover', position: 'centre' })
        .jpeg({ quality: 85 })
        .toBuffer();
    } catch {
      throw this.unsupported();
    }
  }

  private unsupported(): ApiException {
    return new ApiException(
      415,
      'ACCOUNTS_INVALID_PHOTO',
      'Only JPEG, PNG or WebP images are accepted',
    );
  }
}
