import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Readable } from 'node:stream';
import { ApiException } from '../../../shared/presentation/filters/api-exception.js';
import {
  PhotoStorage,
  type StoredPhoto,
} from '../../application/ports/photo-storage.port.js';

@Injectable()
export class S3PhotoStorage extends PhotoStorage {
  private readonly logger = new Logger(S3PhotoStorage.name);
  private readonly client: S3Client;
  private readonly bucket: string;
  private bucketReady = false;

  constructor(config: ConfigService) {
    super();
    this.bucket = config.getOrThrow<string>('S3_BUCKET');
    this.client = new S3Client({
      endpoint: config.getOrThrow<string>('S3_ENDPOINT'),
      region: 'us-east-1', // exigé par le SDK ; sans effet avec MinIO
      forcePathStyle: true, // adresses de la forme http://hôte:9000/bucket/clé (nécessaire avec MinIO)
      credentials: {
        accessKeyId: config.getOrThrow<string>('S3_ACCESS_KEY'),
        secretAccessKey: config.getOrThrow<string>('S3_SECRET_KEY'),
      },
      maxAttempts: 2,
      requestHandler: { connectionTimeout: 3000, requestTimeout: 10000 },
    });
  }

  async put(key: string, data: Buffer, contentType: string): Promise<void> {
    try {
      await this.ensureBucket();
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: data,
          ContentType: contentType,
        }),
      );
    } catch (error) {
      this.unavailable(error);
    }
  }

  async get(key: string): Promise<StoredPhoto | null> {
    try {
      const result = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return {
        body: result.Body as Readable,
        contentType: result.ContentType ?? 'image/jpeg',
      };
    } catch (error) {
      if (this.isNotFound(error)) return null;
      this.unavailable(error);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      );
    } catch (error) {
      this.unavailable(error);
    }
  }

  // Crée le bucket au premier envoi s'il n'existe pas (pratique en développement)
  private async ensureBucket(): Promise<void> {
    if (this.bucketReady) return;
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch (error) {
      if (!this.isNotFound(error)) throw error;
      try {
        await this.client.send(
          new CreateBucketCommand({ Bucket: this.bucket }),
        );
      } catch (createError) {
        if (
          (createError as { name?: string }).name !== 'BucketAlreadyOwnedByYou'
        )
          throw createError;
      }
    }
    this.bucketReady = true;
  }

  private isNotFound(error: unknown): boolean {
    const e = error as {
      name?: string;
      $metadata?: { httpStatusCode?: number };
    };
    return (
      e.name === 'NoSuchKey' ||
      e.name === 'NotFound' ||
      e.$metadata?.httpStatusCode === 404
    );
  }

  // Toute autre erreur = stockage injoignable ou en panne : 503 côté client, détail dans les journaux
  private unavailable(error: unknown): never {
    this.logger.error(
      `Stockage des photos indisponible : ${(error as Error).message}`,
    );
    throw new ApiException(
      503,
      'SERVICE_UNAVAILABLE',
      'Photo storage is unavailable',
    );
  }
}
