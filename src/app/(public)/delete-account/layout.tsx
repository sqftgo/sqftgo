import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Delete Account",
  description:
    "Request permanent deletion of your SqftGo account and associated personal data.",
  alternates: { canonical: "/delete-account" },
};

export default function DeleteAccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}