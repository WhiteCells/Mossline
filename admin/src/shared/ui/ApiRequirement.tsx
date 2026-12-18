import { Banner } from "@astryxdesign/core/Banner";

export function ApiRequirement({ children }: { children: string }) {
  return <Banner status="warning" title={children} container="card" />;
}
