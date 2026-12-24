import { sendMail } from "@/lib/mail/send";
import type { MailProvider, MailSendResult } from "@/lib/mail/types";
import { formatPlanPrice } from "@/features/billing/plans";

export type BillingMailInput = {
  to: string;
  name?: string | null;
  planName: string;
  amountPaise: number;
  paymentId?: string | null;
  periodEnd?: string | null;
};

function rupees(amountPaise: number): string {
  return formatPlanPrice(amountPaise);
}

function wrap(title: string, bodyHtml: string, bodyText: string) {
  const html = `
    <div style="font-family:ui-sans-serif,system-ui,sans-serif;line-height:1.5;color:#1B3864;max-width:560px">
      <p style="font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#C95B3C;font-weight:700;margin:0 0 8px">SqftGo</p>
      <h1 style="font-size:22px;margin:0 0 16px">${title}</h1>
      ${bodyHtml}
      <p style="margin-top:24px;font-size:12px;color:#667">This is a transactional notice for your dealer account.</p>
    </div>
  `;
  return { html, text: bodyText };
}

export async function sendPaymentSuccessMail(
  input: BillingMailInput,
  provider: MailProvider = "mailjet"
): Promise<MailSendResult> {
  const amount = rupees(input.amountPaise);
  const greet = input.name?.trim() || "there";
  const { html, text } = wrap(
    "Payment successful",
    `<p>Hi ${greet},</p>
     <p>We received your SqftGo partner payment of <strong>${amount}</strong> for <strong>${input.planName}</strong>.</p>
     <p>Your plan is active.${input.periodEnd ? ` Current period ends ${input.periodEnd}.` : ""}</p>
     ${input.paymentId ? `<p style="font-size:12px;color:#667">Payment ref: ${input.paymentId}</p>` : ""}`,
    [
      `Hi ${greet},`,
      "",
      `We received your SqftGo partner payment of ${amount} for ${input.planName}.`,
      "Your plan is active.",
      input.periodEnd ? `Current period ends ${input.periodEnd}.` : "",
      input.paymentId ? `Payment ref: ${input.paymentId}` : "",
    ]
      .filter(Boolean)
      .join("\n")
  );

  return sendMail({
    to: input.to,
    subject: `SqftGo: payment received — ${input.planName}`,
    text,
    html,
    provider,
  });
}

export async function sendRefundMail(
  input: BillingMailInput,
  provider: MailProvider = "resend"
): Promise<MailSendResult> {
  const amount = rupees(input.amountPaise);
  const greet = input.name?.trim() || "there";
  const { html, text } = wrap(
    "Refund processed",
    `<p>Hi ${greet},</p>
     <p>A refund of <strong>${amount}</strong> for <strong>${input.planName}</strong> has been initiated.</p>
     <p>It typically reaches the original payment method in 5–7 business days.</p>
     ${input.paymentId ? `<p style="font-size:12px;color:#667">Original payment ref: ${input.paymentId}</p>` : ""}`,
    [
      `Hi ${greet},`,
      "",
      `A refund of ${amount} for ${input.planName} has been initiated.`,
      "It typically reaches the original payment method in 5–7 business days.",
      input.paymentId ? `Original payment ref: ${input.paymentId}` : "",
    ]
      .filter(Boolean)
      .join("\n")
  );

  return sendMail({
    to: input.to,
    subject: `SqftGo: refund for ${input.planName}`,
    text,
    html,
    provider,
  });
}
