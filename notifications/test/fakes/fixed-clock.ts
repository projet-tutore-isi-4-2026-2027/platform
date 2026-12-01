import { Clock } from '../../src/application/ports/clock.port.js';

export const NOW = new Date('2026-11-30T21:00:00Z');

export class FixedClock extends Clock {
  now(): Date {
    return NOW;
  }
}
