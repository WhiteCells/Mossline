import type { ReactNode } from "react";

interface CollectionEntryProps {
  date: string | null;
  marker?: ReactNode;
  children: ReactNode;
}

/** 文章和动态使用相同的日期栏，窄屏时置于正文上方。 */
export function CollectionEntry({
  date,
  marker,
  children,
}: CollectionEntryProps) {
  return (
    <article className="collection-entry">
      {(date || marker) && (
        <header className="entry-date">
          {date && (
            <time dateTime={date}>
              {date.slice(0, 10).replaceAll("-", ".")}
            </time>
          )}
          {marker}
        </header>
      )}
      {children}
    </article>
  );
}
