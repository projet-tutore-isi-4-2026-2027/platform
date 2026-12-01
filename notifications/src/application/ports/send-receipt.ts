/** What a provider returns once it has ACCEPTED a message (not necessarily delivered it). */
export interface SendReceipt {
  /** Identifier given by the provider (support, delivery reports), or null if it gives none. */
  readonly providerMessageId: string | null;
}
