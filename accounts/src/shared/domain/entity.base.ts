export abstract class EntityBase<TId extends string = string> {
  protected constructor(readonly id: TId) {}

  equals(other?: EntityBase<TId>): boolean {
    return (
      other !== undefined &&
      other !== null &&
      this.constructor === other.constructor &&
      this.id === other.id
    );
  }
}
