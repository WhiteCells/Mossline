import type { ReactNode } from "react";
import { AsyncState, type AsyncStateProps } from "./AsyncState";
import { PageHero } from "./PageHero";

interface ContentPageProps extends AsyncStateProps {
  title: string;
  summary?: ReactNode;
  className?: string;
}

export function ContentPage({
  title,
  summary,
  className,
  ...state
}: ContentPageProps) {
  return (
    <>
      <PageHero title={title}>{summary}</PageHero>
      <section
        className={`inner-page section-shell${className ? ` ${className}` : ""}`}
      >
        <AsyncState {...state} />
      </section>
    </>
  );
}
