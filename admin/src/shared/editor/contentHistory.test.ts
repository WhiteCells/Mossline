import assert from "node:assert/strict";
import test from "node:test";
import {
  createContentHistory,
  currentContent,
  getContentHistoryAvailability,
  pushContentHistory,
  redoContent,
  updateCurrentContentPosition,
  undoContent,
} from "./contentHistory.ts";

const snapshot = (
  value: string,
  selectionStart = value.length,
  scrollTop = 0,
) => ({
  value,
  selectionStart,
  selectionEnd: selectionStart,
  scrollTop,
});

test("undo and redo restore the previous text and cursor", () => {
  let history = createContentHistory(snapshot("first", 0));
  history = pushContentHistory(history, snapshot("second", 3), "discrete", 1);

  history = undoContent(history);
  assert.deepEqual(currentContent(history), snapshot("first", 0));
  assert.deepEqual(getContentHistoryAvailability(history), {
    canUndo: false,
    canRedo: true,
  });

  history = redoContent(history);
  assert.deepEqual(currentContent(history), snapshot("second", 3));
});

test("initial cursor starts at textarea default, then records actual location", () => {
  let history = createContentHistory(snapshot("existing draft", 0));
  history = pushContentHistory(
    history,
    snapshot("edited draft", 7),
    "typing",
    1,
  );
  history = updateCurrentContentPosition(history, 4, 4, 0);
  history = undoContent(history);

  assert.deepEqual(currentContent(history), snapshot("existing draft", 0));
});

test("consecutive typing is grouped and toolbar edits remain separate", () => {
  let history = createContentHistory(snapshot(""));
  history = pushContentHistory(history, snapshot("a"), "typing", 100);
  history = pushContentHistory(history, snapshot("ab"), "typing", 300);
  history = pushContentHistory(history, snapshot("**ab**", 2), "discrete", 350);
  history = pushContentHistory(history, snapshot("**abc**", 5), "typing", 500);

  assert.deepEqual(currentContent(undoContent(history)), snapshot("**ab**", 2));
  assert.deepEqual(
    currentContent(undoContent(undoContent(undoContent(history)))),
    snapshot("", 0),
  );
});

test("a new edit after undo discards the redo branch", () => {
  let history = createContentHistory(snapshot("one"));
  history = pushContentHistory(history, snapshot("two"), "discrete", 1);
  history = pushContentHistory(history, snapshot("three"), "discrete", 2);
  history = undoContent(history);
  history = pushContentHistory(history, snapshot("changed"), "discrete", 3);

  assert.deepEqual(currentContent(history), snapshot("changed"));
  assert.equal(getContentHistoryAvailability(history).canRedo, false);
});

test("caret and editor scroll position are restored across undo and redo", () => {
  let history = createContentHistory(
    snapshot("first line\nsecond line", 4, 12),
  );
  history = pushContentHistory(
    history,
    snapshot("first line changed\nsecond line", 18, 28),
    "discrete",
    1,
  );

  history = updateCurrentContentPosition(history, 6, 6, 33);
  history = undoContent(history);
  assert.deepEqual(
    currentContent(history),
    snapshot("first line\nsecond line", 4, 12),
  );

  history = redoContent(history);
  assert.deepEqual(
    currentContent(history),
    snapshot("first line changed\nsecond line", 6, 33),
  );
});

test("history is bounded", () => {
  let history = createContentHistory(snapshot("0"));
  for (let value = 1; value <= 110; value += 1) {
    history = pushContentHistory(
      history,
      snapshot(String(value)),
      "discrete",
      value,
    );
  }

  assert.equal(history.entries.length, 100);
  assert.equal(currentContent(history).value, "110");
});
