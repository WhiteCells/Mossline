import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export interface PageHeroProps {
  title: string;
  description?: string;
  children?: ReactNode;
}

export function PageHero({ title, description, children }: PageHeroProps) {
  return (
    <header className="page-hero section-shell">
      <HStack align="end" justify="between" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1} className="page-hero__title">
            {title}
          </Heading>
          {description && (
            <Text type="body" color="secondary">
              {description}
            </Text>
          )}
        </VStack>
        {children}
      </HStack>
    </header>
  );
}
