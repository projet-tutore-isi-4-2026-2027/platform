import type { DeliveryStatus } from '../delivery/delivery-record.js';

/** What happened to one send request: a delivery status, or DUPLICATE when the event was already processed. */
export type SendOutcome = DeliveryStatus | 'DUPLICATE';
