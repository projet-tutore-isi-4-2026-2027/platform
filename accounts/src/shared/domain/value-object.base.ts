export abstract class ValueObjectBase<TProps extends object> {
  protected constructor(protected readonly props: Readonly<TProps>) {}

  equals(other?: ValueObjectBase<TProps>): boolean {
    if (!other || this.constructor !== other.constructor) return false;

    const keys = Object.keys(this.props) as (keyof TProps)[];
    const otherKeys = Object.keys(other.props) as (keyof TProps)[];
    return (
      keys.length === otherKeys.length &&
      keys.every(
        (key) =>
          Object.prototype.hasOwnProperty.call(other.props, key) &&
          Object.is(this.props[key], other.props[key]),
      )
    );
  }
}
