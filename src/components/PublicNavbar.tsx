"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";

export function PublicNavbar() {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";

  return (
    <TopNav
      label="Primary"
      heading={
        <TopNavHeading
          logo={
            <StatusDot
              variant="success"
              label="Abuja network operational"
              isPulsing
            />
          }
          heading="Nexusgrid NFiber"
          headingHref="/"
        />
      }
      endContent={
        <HStack gap={3} vAlign="center">
          <Link href="/admin" color="secondary" isStandalone size="sm">
            Admin
          </Link>
          <Button
            label="Customer Portal"
            href="/dashboard"
            size="sm"
            variant={isDashboard ? "primary" : "secondary"}
            endContent={<Icon icon={ArrowUpRight} size="xsm" />}
          />
        </HStack>
      }
    />
  );
}

export function PublicShell({
  children,
  banner,
}: {
  children: React.ReactNode;
  banner?: React.ReactNode;
}) {
  return (
    <AppShell
      variant="section"
      height="auto"
      banner={banner}
      topNav={<PublicNavbar />}
    >
      {children}
    </AppShell>
  );
}
