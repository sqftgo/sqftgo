export type MailProvider = "mailjet" | "resend";

export type MailMessage = {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  /** Force one provider. Default chain is Mailjet → Resend. */
  provider?: MailProvider;
};

export type MailSendResult = {
  ok: boolean;
  provider?: MailProvider;
  error?: string;
  skipped?: boolean;
};
