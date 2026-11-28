import React from "react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <PublicNavbar />
      <CheckoutFlow />
    </div>
  );
}
