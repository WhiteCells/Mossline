import type { ReactNode } from "react";
import {
  BreadcrumbItem as AstryxBreadcrumbItem,
  Breadcrumbs,
} from "@astryxdesign/core/Breadcrumbs";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "react-router-dom";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({
  title,
  description,
  eyebrow,
  breadcrumbs,
  actions,
  children,
}: PageHeaderProps) {
  return (
    <VStack as="header" gap={3} className="page-header">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs variant="supporting" label="面包屑导航">
          {breadcrumbs.map((item, index) => (
            <AstryxBreadcrumbItem
              key={`${item.label}-${index}`}
              href={item.href}
              as={item.href ? Link : undefined}
              isCurrent={!item.href}
            >
              {item.label}
            </AstryxBreadcrumbItem>
          ))}
        </Breadcrumbs>
      )}
      <HStack
        gap={4}
        justify="between"
        align="center"
        wrap="wrap"
        className="page-header__row"
      >
        <VStack gap={1} className="page-header__copy">
          {eyebrow && (
            <Text
              type="supporting"
              weight="semibold"
              color="accent"
              className="page-header__eyebrow"
            >
              {eyebrow}
            </Text>
          )}
          <Heading level={1} className="page-header__title">
            {title}
          </Heading>
          {description && (
            <Text
              type="body"
              color="secondary"
              className="page-header__description"
            >
              {description}
            </Text>
          )}
        </VStack>
        {actions && (
          <HStack
            gap={2}
            align="center"
            wrap="wrap"
            className="page-header__actions"
          >
            {actions}
          </HStack>
        )}
      </HStack>
      {children}
    </VStack>
  );
}
