import { z } from "zod";

export const verifyBuyerContactPaymentSchema = z.object({
  razorpayOrderId: z.string().trim().min(3).max(120),
  razorpayPaymentId: z.string().trim().min(3).max(120),
  razorpaySignature: z.string().trim().min(3).max(256),
});

export function buyerContactZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid request";
}
