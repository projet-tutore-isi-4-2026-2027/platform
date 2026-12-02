export class DeleteProfilePhotoCommand {
  constructor(
    public readonly userId: string,
    public readonly role: string,
  ) {}
}
