import type { Readable } from 'node:stream';

export interface StoredPhoto {
  body: Readable;
  contentType: string;
}

// Ce dont le service a besoin pour ranger des photos (le « comment » est dans l'adaptateur)
export abstract class PhotoStorage {
  abstract put(key: string, data: Buffer, contentType: string): Promise<void>;
  // Retourne null si la photo n'existe pas
  abstract get(key: string): Promise<StoredPhoto | null>;
  abstract delete(key: string): Promise<void>;
}
