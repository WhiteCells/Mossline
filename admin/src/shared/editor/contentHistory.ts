export type ContentEditKind = "typing" | "discrete";

export interface ContentSnapshot {
  value: string;
  selectionStart: number;
  selectionEnd: number;
  scrollTop: number;
}

export interface ContentHistory {
  entries: ContentSnapshot[];
  index: number;
  lastEditAt: number;
  lastEditKind: ContentEditKind | null;
}

export interface ContentHistoryAvailability {
  canUndo: boolean;
  canRedo: boolean;
}

const maximumEntries = 100;
const typingGroupInterval = 750;

export function createContentHistory(
  snapshot: ContentSnapshot,
): ContentHistory {
  return {
    entries: [snapshot],
    index: 0,
    lastEditAt: 0,
    lastEditKind: null,
  };
}

export function currentContent(history: ContentHistory): ContentSnapshot {
  return (
    history.entries[history.index] ?? {
      value: "",
      selectionStart: 0,
      selectionEnd: 0,
      scrollTop: 0,
    }
  );
}

export function updateCurrentContentPosition(
  history: ContentHistory,
  selectionStart: number,
  selectionEnd: number,
  scrollTop: number,
): ContentHistory {
  const snapshot = currentContent(history);
  if (
    snapshot.selectionStart === selectionStart &&
    snapshot.selectionEnd === selectionEnd &&
    snapshot.scrollTop === scrollTop
  ) {
    return history;
  }

  const entries = [...history.entries];
  entries[history.index] = {
    ...snapshot,
    selectionStart,
    selectionEnd,
    scrollTop,
  };
  return { ...history, entries };
}

export function getContentHistoryAvailability(
  history: ContentHistory,
): ContentHistoryAvailability {
  return {
    canUndo: history.index > 0,
    canRedo: history.index < history.entries.length - 1,
  };
}

export function pushContentHistory(
  history: ContentHistory,
  snapshot: ContentSnapshot,
  kind: ContentEditKind,
  editedAt: number,
): ContentHistory {
  if (snapshot.value === currentContent(history).value) return history;

  const entries = history.entries.slice(0, history.index + 1);
  const canGroupTyping =
    kind === "typing" &&
    history.lastEditKind === "typing" &&
    editedAt - history.lastEditAt <= typingGroupInterval &&
    history.index === entries.length - 1 &&
    entries.length > 1;

  if (canGroupTyping) {
    entries[entries.length - 1] = snapshot;
  } else {
    entries.push(snapshot);
  }

  if (entries.length > maximumEntries) entries.shift();

  return {
    entries,
    index: entries.length - 1,
    lastEditAt: editedAt,
    lastEditKind: kind,
  };
}

export function undoContent(history: ContentHistory): ContentHistory {
  if (history.index === 0) return history;
  return {
    ...history,
    index: history.index - 1,
    lastEditAt: 0,
    lastEditKind: null,
  };
}

export function redoContent(history: ContentHistory): ContentHistory {
  if (history.index >= history.entries.length - 1) return history;
  return {
    ...history,
    index: history.index + 1,
    lastEditAt: 0,
    lastEditKind: null,
  };
}
