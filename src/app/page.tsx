import React from "react";
import { PublicShell } from "@/components/PublicNavbar";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";

export default function HomePage() {
  return (
    <PublicShell>
      <CheckoutFlow />
    </PublicShell>
  );
}
