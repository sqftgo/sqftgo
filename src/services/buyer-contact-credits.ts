import { apiClient } from "@/lib/api/client";

export type BuyerContactCreditsSummary = {
  freeLimit: number;
  bonusCredits: number;
  usedCredits: number;
  remaining: number;
};

export type BuyerContactCreditOrder = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  paymentRecordId: string;
  pack: {
    id: string;
    name: string;
    credits: number;
    amountPaise: number;
  };
};

export type BuyerContactCreditVerifyResult = {
  alreadyProcessed: boolean;
  credits: BuyerContactCreditsSummary;
};

export const buyerContactCreditsApi = {
  get(): Promise<BuyerContactCreditsSummary> {
    return apiClient<BuyerContactCreditsSummary>("/api/buyer/contact-credits");
  },

  createOrder(): Promise<BuyerContactCreditOrder> {
    return apiClient<BuyerContactCreditOrder>("/api/buyer/contact-credits/order", {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  verify(input: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<BuyerContactCreditVerifyResult> {
    return apiClient<BuyerContactCreditVerifyResult>(
      "/api/buyer/contact-credits/verify",
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  },
};

export const buyerContactCreditsService = buyerContactCreditsApi;
