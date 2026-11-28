"use client";

import React from "react";
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Router,
  Users,
} from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { NavIcon } from "@astryxdesign/core/NavIcon";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import type { AdminProfile } from "@/types/api";

export type AdminTab = "overview" | "subscribers" | "locations" | "routers";

interface AdminSidebarProps {
  admin: AdminProfile;
  activeTab: AdminTab;
  pendingInstallCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
}

const ROLE_TOKEN_COLOR: Record<
  AdminProfile["role"],
  "green" | "yellow" | "gray"
> = {
  super_admin: "green",
  support: "yellow",
  field_tech: "gray",
};

export function AdminSidebar({
  admin,
  activeTab,
  pendingInstallCount,
  onSelectTab,
  onLogout,
}: AdminSidebarProps) {
  return (
    <SideNav
      collapsible={{ hasButton: true }}
      header={
        <SideNavHeading
          icon={
            <NavIcon
              icon={
                <StatusDot
                  variant="success"
                  label="NOC operational"
                  isPulsing
                />
              }
            />
          }
          heading="Nexusgrid NOC"
          subheading="Abuja Operations"
          headingHref="/"
        />
      }
      footer={
        <VStack gap={3} padding={1}>
          <HStack justify="between" vAlign="start" gap={2}>
            <VStack gap={0.5}>
              <Text weight="semibold" maxLines={1}>
                {admin.full_name}
              </Text>
              <Text type="supporting" color="secondary" maxLines={1}>
                {admin.email}
              </Text>
            </VStack>
            <Token
              size="sm"
              color={ROLE_TOKEN_COLOR[admin.role] ?? "gray"}
              label={admin.role}
            />
          </HStack>

          <Button
            label="Logout"
            variant="secondary"
            size="sm"
            width="100%"
            icon={<LogOut size={14} />}
            onClick={onLogout}
          />
        </VStack>
      }
    >
      <SideNavSection title="Operations">
        <SideNavItem
          label="Overview"
          icon={<LayoutDashboard size={16} />}
          isSelected={activeTab === "overview"}
          onClick={() => onSelectTab("overview")}
        />
        <SideNavItem
          label="Subscribers"
          icon={<Users size={16} />}
          isSelected={activeTab === "subscribers"}
          onClick={() => onSelectTab("subscribers")}
          endContent={
            pendingInstallCount > 0 ? (
              <Badge variant="warning" label={String(pendingInstallCount)} />
            ) : undefined
          }
        />
        <SideNavItem
          label="Locations"
          icon={<MapPin size={16} />}
          isSelected={activeTab === "locations"}
          onClick={() => onSelectTab("locations")}
        />
        <SideNavItem
          label="Routers"
          icon={<Router size={16} />}
          isSelected={activeTab === "routers"}
          onClick={() => onSelectTab("routers")}
        />
      </SideNavSection>
    </SideNav>
  );
}
