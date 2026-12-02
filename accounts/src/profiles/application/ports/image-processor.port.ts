// Transforme l'image envoyée par l'utilisateur en photo de profil
export abstract class ImageProcessor {
  // Retourne un JPEG carré, sans métadonnées. Lance une erreur 415 si le fichier n'est pas une image acceptée.
  abstract toAvatar(input: Buffer): Promise<Buffer>;
}
