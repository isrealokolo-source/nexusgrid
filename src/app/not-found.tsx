"use client";

import React from "react";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { Section } from "@astryxdesign/core/Section";
import { PublicShell } from "@/components/PublicNavbar";

export default function NotFound() {
  return (
    <PublicShell>
      <Center minHeight="70dvh" padding={6}>
        <Section variant="transparent" maxWidth={480}>
          <EmptyState
            headingLevel={1}
            icon={<Compass size={28} />}
            title="404 — Route not found"
            description="The requested Nexusgrid NFiber page does not exist or may have moved."
            actions={
              <HStack gap={2} vAlign="center" justify="center" wrap="wrap">
                <Button
                  label="Order NFiber"
                  href="/"
                  variant="primary"
                  icon={<ArrowLeft size={16} />}
                />
                <Button
                  label="Customer Portal"
                  href="/dashboard"
                  variant="secondary"
                />
              </HStack>
            }
          />
        </Section>
      </Center>
    </PublicShell>
  );
}
