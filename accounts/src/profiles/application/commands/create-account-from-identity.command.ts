export class CreateAccountFromIdentityCommand {
  constructor(
    public readonly userId: string,
    public readonly role: string,
    public readonly locale = 'fr',
    public readonly occurredAt = new Date(),
  ) {}
}
