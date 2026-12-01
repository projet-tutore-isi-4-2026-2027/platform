/** SMTP connection: Mailpit locally (localhost:1025), Brevo in production (smtp-relay.brevo.com:587). */
export interface SmtpSettings {
  readonly host: string;
  readonly port: number;
  readonly secure: boolean;
  readonly user: string | undefined;
  readonly password: string | undefined;
  /** Sender shown to the recipient, e.g. "LightWay <no-reply@lightway.cm>". */
  readonly from: string;
}
