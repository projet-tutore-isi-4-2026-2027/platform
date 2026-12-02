export class UploadProfilePhotoCommand {
  constructor(
    public readonly userId: string,
    public readonly role: string,
    public readonly file: Buffer | undefined,
    public readonly fileSize: number | undefined,
  ) {}
}
