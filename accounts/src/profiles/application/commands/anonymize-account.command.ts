export class AnonymizeAccountCommand {
  constructor(
    public readonly userId: string,
    public readonly occurredAt: Date,
  ) {}
}
