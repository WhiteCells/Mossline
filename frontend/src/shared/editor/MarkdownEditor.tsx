import {
  Bold,
  CheckSquare,
  Code2,
  Columns2,
  Eye,
  FileCode2,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  Library,
  Link,
  List,
  ListOrdered,
  MessageSquareQuote,
  Pencil,
  Redo2,
  Sigma,
  Table2,
  Undo2,
  UploadCloud,
  Workflow,
  X,
} from "lucide-react";
import {
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "../ui/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../api/admin/query";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { createRandomId } from "../utils/randomId";
import { AttachmentPicker } from "./AttachmentPicker";
import { formatList, type ListKind } from "./formatList";
import { LoadingState } from "../ui/States";
import {
  createContentHistory,
  currentContent,
  getContentHistoryAvailability,
  pushContentHistory,
  redoContent,
  undoContent,
  updateCurrentContentPosition,
  type ContentEditKind,
  type ContentHistory,
  type ContentSnapshot,
} from "./contentHistory";
import type {
  AttachmentLibraryItem,
  AttachmentOwner,
  EditorMode,
  UploadAttachment,
  UploadedAttachment,
} from "./types";
import {
  createAttachmentUploader,
  createUniqueUploadFile,
  renameFile,
} from "./upload";

type UploadStatus = "preparing" | "uploading" | "failed";

interface UploadTask {
  id: string;
  file: File;
  draftName: string;
  progress: number;
  status: UploadStatus;
  error?: string;
}

type InsertTemplate =
  | { list: ListKind }
  | {
      before: string;
      after?: string;
      placeholder?: string;
      lineStart?: boolean;
    };

export interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** 保存成功后更新此值，用于清除编辑器的未保存标记 */
  savedValue?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onAutoSave?: (value: string) => void | Promise<void>;
  autoSaveDelay?: number;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string | null;
  minHeight?: number;
  defaultMode?: EditorMode;
  id?: string;
  owner?: AttachmentOwner;
  uploadAttachment?: UploadAttachment;
  onAttachmentUploaded?: (attachment: UploadedAttachment) => void;
  onUploadError?: (error: Error, file: File) => void;
  confirmLeaveMessage?: string;
  className?: string;
}

const isImage = (file: File) => file.type.startsWith("image/");

const attachmentMarkdown = (
  attachment: Pick<UploadedAttachment, "name" | "url" | "mimeType">,
) => {
  const safeName = attachment.name.replace(/[[\]]/g, "\\$&");
  const safeUrl = attachment.url.replace(/[()\s]/g, (character) =>
    character === " " ? "%20" : `\\${character}`,
  );
  const image =
    attachment.mimeType?.startsWith("image/") === true ||
    /\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#].*)?$/i.test(attachment.url);
  return image ? `![${safeName}](${safeUrl})` : `[${safeName}](${safeUrl})`;
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "附件上传失败，请稍后重试";

const MarkdownPreview = lazy(() =>
  import("./MarkdownPreview").then(({ MarkdownPreview }) => ({
    default: MarkdownPreview,
  })),
);

/** 受控 Markdown 编辑器，集中处理格式插入、图片上传和未保存提醒 */
export function MarkdownEditor({
  value,
  onChange,
  savedValue,
  onDirtyChange,
  onAutoSave,
  autoSaveDelay = 1500,
  ariaLabel,
  placeholder = "使用 Markdown 开始写作…",
  disabled = false,
  required = false,
  error,
  minHeight = 520,
  defaultMode = "split",
  id = "markdown-editor-input",
  owner,
  uploadAttachment,
  onAttachmentUploaded,
  onUploadError,
  confirmLeaveMessage = "当前内容尚未保存，确定要离开吗？",
  className = "",
}: MarkdownEditorProps) {
  const initialValue = useRef(savedValue ?? value);
  const valueRef = useRef(value);
  valueRef.current = value;
  const cleanValue = savedValue ?? initialValue.current;
  const dirty = value !== cleanValue;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const historyRef = useRef<ContentHistory>(
    createContentHistory({
      value,
      selectionStart: 0,
      selectionEnd: 0,
      scrollTop: 0,
    }),
  );
  const historyIdentityRef = useRef(id);
  const [historyAvailability, setHistoryAvailability] = useState(() =>
    getContentHistoryAvailability(historyRef.current),
  );
  const queryClient = useQueryClient();
  const abortControllers = useRef(new Map<string, AbortController>());
  const [mode, setMode] = useState<EditorMode>(defaultMode);
  const [dragging, setDragging] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const uploader = useMemo(
    () => uploadAttachment ?? createAttachmentUploader(),
    [uploadAttachment],
  );

  useEffect(() => {
    const identityChanged = historyIdentityRef.current !== id;
    historyIdentityRef.current = id;
    if (!identityChanged && currentContent(historyRef.current).value === value)
      return;
    const textarea = textareaRef.current;
    historyRef.current = createContentHistory({
      value,
      selectionStart: textarea?.selectionStart ?? 0,
      selectionEnd: textarea?.selectionEnd ?? 0,
      scrollTop: textarea?.scrollTop ?? 0,
    });
    setHistoryAvailability(getContentHistoryAvailability(historyRef.current));
  }, [id, value]);

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty || disabled) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const handleLinkClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (
        link.target === "_blank" ||
        link.download ||
        link.href === window.location.href ||
        link.getAttribute("href")?.startsWith("#")
      ) {
        return;
      }
      if (!window.confirm(confirmLeaveMessage)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleLinkClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleLinkClick, true);
    };
  }, [confirmLeaveMessage, dirty, disabled]);

  useEffect(() => {
    if (!onAutoSave || !dirty || disabled) return;
    const timer = window.setTimeout(() => {
      Promise.resolve(onAutoSave(value)).catch((caught: unknown) => {
        setAnnouncement(`自动保存失败：${errorMessage(caught)}`);
      });
    }, autoSaveDelay);
    return () => window.clearTimeout(timer);
  }, [autoSaveDelay, dirty, disabled, onAutoSave, value]);

  useEffect(() => {
    const controllers = abortControllers.current;
    return () => {
      for (const controller of controllers.values()) {
        controller.abort();
      }
      controllers.clear();
    };
  }, []);

  const setTask = useCallback(
    (id: string, update: (task: UploadTask) => UploadTask) => {
      setUploadTasks((tasks) =>
        tasks.map((task) => (task.id === id ? update(task) : task)),
      );
    },
    [],
  );

  const commitContent = useCallback(
    (
      nextValue: string,
      kind: ContentEditKind,
      selectionStart: number,
      selectionEnd = selectionStart,
      scrollTop = textareaRef.current?.scrollTop ?? 0,
    ) => {
      const nextSnapshot: ContentSnapshot = {
        value: nextValue,
        selectionStart,
        selectionEnd,
        scrollTop,
      };
      historyRef.current = pushContentHistory(
        historyRef.current,
        nextSnapshot,
        kind,
        Date.now(),
      );
      valueRef.current = nextValue;
      setHistoryAvailability(getContentHistoryAvailability(historyRef.current));
      onChange(nextValue);
    },
    [onChange],
  );

  const rememberEditorPosition = useCallback(
    (textarea: HTMLTextAreaElement) => {
      historyRef.current = updateCurrentContentPosition(
        historyRef.current,
        textarea.selectionStart,
        textarea.selectionEnd,
        textarea.scrollTop,
      );
    },
    [],
  );

  const rememberPositionBeforeToolbarAction = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const pageScrollX = window.scrollX;
    const pageScrollY = window.scrollY;
    const selectionStart = textarea.selectionStart;
    const selectionEnd = textarea.selectionEnd;
    const scrollTop = textarea.scrollTop;
    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(selectionStart, selectionEnd);
    textarea.scrollTop = scrollTop;
    rememberEditorPosition(textarea);
    window.scrollTo({
      left: pageScrollX,
      top: pageScrollY,
      behavior: "instant",
    });
  }, [rememberEditorPosition]);

  const restoreHistory = useCallback(
    (direction: "undo" | "redo") => {
      const nextHistory =
        direction === "undo"
          ? undoContent(historyRef.current)
          : redoContent(historyRef.current);
      historyRef.current = nextHistory;
      const snapshot = currentContent(nextHistory);
      valueRef.current = snapshot.value;
      setHistoryAvailability(getContentHistoryAvailability(nextHistory));
      onChange(snapshot.value);
      window.requestAnimationFrame(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.focus({ preventScroll: true });
        textarea.setSelectionRange(
          snapshot.selectionStart,
          snapshot.selectionEnd,
        );
        textarea.scrollTop = snapshot.scrollTop;
      });
    },
    [onChange],
  );

  // 在指定位置或当前选区插入正文，补全换行并在渲染后恢复光标
  const insertText = useCallback(
    (text: string, position?: number) => {
      const textarea = textareaRef.current;
      const currentValue = valueRef.current;
      const start = position ?? textarea?.selectionStart ?? currentValue.length;
      const end = position ?? textarea?.selectionEnd ?? start;
      const prefix = start > 0 && currentValue[start - 1] !== "\n" ? "\n" : "";
      const suffix =
        start < currentValue.length && currentValue[start] !== "\n" ? "\n" : "";
      const insertion = `${prefix}${text}${suffix}`;
      const nextValue = `${currentValue.slice(0, start)}${insertion}${currentValue.slice(end)}`;
      commitContent(nextValue, "discrete", start + insertion.length);
      window.requestAnimationFrame(() => {
        textareaRef.current?.focus();
        const cursor = start + insertion.length;
        textareaRef.current?.setSelectionRange(cursor, cursor);
      });
    },
    [commitContent],
  );

  // 为选中文本套用 Markdown 模板，无选区时使用占位文本并选中它
  const applyTemplate = useCallback(
    (template: InsertTemplate) => {
      if (disabled) return;
      const textarea = textareaRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentValue = valueRef.current;
      const replace = (next: string, from: number, to: number) => {
        commitContent(next, "discrete", from, to);
        window.requestAnimationFrame(() => {
          textarea.focus();
          textarea.setSelectionRange(from, to);
        });
      };
      if ("list" in template) {
        const result = formatList(currentValue, start, end, template.list);
        replace(result.value, result.selectionStart, result.selectionEnd);
        return;
      }
      const {
        before,
        after = "",
        placeholder: fallback = "文本",
        lineStart,
      } = template;
      const selected = currentValue.slice(start, end) || fallback;
      const needsLineBreak =
        lineStart && start > 0 && currentValue[start - 1] !== "\n";
      const prefix = needsLineBreak ? `\n${before}` : before;
      const replacement = `${prefix}${selected}${after}`;
      const nextValue = `${currentValue.slice(0, start)}${replacement}${currentValue.slice(end)}`;
      const selectionStart = start + prefix.length;
      replace(nextValue, selectionStart, selectionStart + selected.length);
    },
    [commitContent, disabled],
  );

  // 上传任务独立维护取消控制器，成功后插入附件，失败后保留任务供重试
  const startUpload = useCallback(
    async (task: UploadTask) => {
      if (disabled) return;
      const name = task.draftName.trim();
      if (!name) {
        setTask(task.id, (current) => ({
          ...current,
          error: "文件名不能为空",
          status: "failed",
        }));
        return;
      }

      const file =
        name === task.file.name ? task.file : renameFile(task.file, name);
      const controller = new AbortController();
      abortControllers.current.set(task.id, controller);
      setTask(task.id, (current) => ({
        ...current,
        file,
        status: "uploading",
        progress: 0,
        error: undefined,
      }));

      try {
        const attachment = await uploader({
          file,
          owner,
          signal: controller.signal,
          onProgress: (progress) =>
            setTask(task.id, (current) => ({ ...current, progress })),
        });
        abortControllers.current.delete(task.id);
        insertText(attachmentMarkdown(attachment));
        setUploadTasks((tasks) => tasks.filter((item) => item.id !== task.id));
        setAnnouncement(`${attachment.name} 上传成功并已插入正文`);
        void queryClient.invalidateQueries({
          queryKey: queryKeys.attachments.all,
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
        onAttachmentUploaded?.(attachment);
      } catch (caught) {
        abortControllers.current.delete(task.id);
        if (caught instanceof DOMException && caught.name === "AbortError") {
          setUploadTasks((tasks) =>
            tasks.filter((item) => item.id !== task.id),
          );
          return;
        }
        const message = errorMessage(caught);
        setTask(task.id, (current) => ({
          ...current,
          status: "failed",
          error: message,
        }));
        setAnnouncement(`${file.name} 上传失败：${message}`);
        onUploadError?.(
          caught instanceof Error ? caught : new Error(message),
          file,
        );
      }
    },
    [
      disabled,
      insertText,
      queryClient,
      onAttachmentUploaded,
      onUploadError,
      owner,
      setTask,
      uploader,
    ],
  );

  // 仅将图片加入队列，生成独立任务及文件名，并按入口决定是否立即上传
  const enqueueFiles = useCallback(
    (files: readonly File[], immediate: boolean) => {
      const images = files.filter(isImage);
      if (images.length === 0) {
        setAnnouncement("仅支持上传图片到正文");
        return;
      }
      const tasks = images.map((original): UploadTask => {
        const file = createUniqueUploadFile(original);
        return {
          id: createRandomId(),
          file,
          draftName: file.name,
          progress: 0,
          status: immediate ? "uploading" : "preparing",
        };
      });
      setUploadTasks((current) => [...current, ...tasks]);
      if (immediate) {
        for (const task of tasks) {
          // 上传函数负责实际状态更新和错误处理，此处无需重复捕获异常
          void startUpload({ ...task, status: "preparing" });
        }
      }
    },
    [startUpload],
  );

  function chooseImages() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.onchange = () => enqueueFiles(Array.from(input.files ?? []), false);
    input.click();
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled || mode === "preview") return;
    setDragging(false);
    enqueueFiles(Array.from(event.dataTransfer.files), true);
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (disabled) return;
    const images = Array.from(event.clipboardData.files).filter(isImage);
    if (images.length === 0) return;
    event.preventDefault();
    enqueueFiles(images, true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.ctrlKey || event.metaKey) {
      const key = event.key.toLowerCase();
      if (key === "z") {
        event.preventDefault();
        restoreHistory(event.shiftKey ? "redo" : "undo");
        return;
      }
      if (key === "y") {
        event.preventDefault();
        restoreHistory("redo");
        return;
      }
    }
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.key.toLowerCase() === "b") {
      event.preventDefault();
      applyTemplate({ before: "**", after: "**", placeholder: "粗体文本" });
    }
    if (event.key.toLowerCase() === "i") {
      event.preventDefault();
      applyTemplate({ before: "*", after: "*", placeholder: "斜体文本" });
    }
  };

  const cancelTask = (id: string) => {
    abortControllers.current.get(id)?.abort();
    setUploadTasks((tasks) => tasks.filter((task) => task.id !== id));
  };

  const selectAttachment = (attachment: AttachmentLibraryItem) => {
    insertText(attachmentMarkdown(attachment));
    setPickerOpen(false);
    setAnnouncement(`${attachment.name} 已插入正文`);
  };

  const toolbar = [
    {
      label: "一级标题",
      icon: Heading1,
      template: { before: "# ", placeholder: "标题", lineStart: true },
    },
    {
      label: "二级标题",
      icon: Heading2,
      template: { before: "## ", placeholder: "标题", lineStart: true },
    },
    {
      label: "粗体（Ctrl+B）",
      icon: Bold,
      template: { before: "**", after: "**", placeholder: "粗体文本" },
    },
    {
      label: "斜体（Ctrl+I）",
      icon: Italic,
      template: { before: "*", after: "*", placeholder: "斜体文本" },
    },
    {
      label: "引用",
      icon: MessageSquareQuote,
      template: { before: "> ", placeholder: "引用内容", lineStart: true },
    },
    {
      label: "无序列表",
      icon: List,
      template: { list: "unordered" },
    },
    {
      label: "有序列表",
      icon: ListOrdered,
      template: { list: "ordered" },
    },
    {
      label: "任务列表",
      icon: CheckSquare,
      template: { list: "task" },
    },
    {
      label: "链接",
      icon: Link,
      template: { before: "[", after: "](https://)", placeholder: "链接文字" },
    },
    {
      label: "行内代码",
      icon: Code2,
      template: { before: "`", after: "`", placeholder: "code" },
    },
    {
      label: "代码块",
      icon: FileCode2,
      template: {
        before: "```\n",
        after: "\n```",
        placeholder: "code",
        lineStart: true,
      },
    },
    {
      label: "Mermaid 图表",
      icon: Workflow,
      template: {
        before: "```mermaid\n",
        after: "\n```\n",
        placeholder: "flowchart LR\n  A[起点] --> B[终点]",
        lineStart: true,
      },
    },
    {
      label: "表格",
      icon: Table2,
      template: {
        before: "| 列 1 | 列 2 |\n| --- | --- |\n| ",
        after: " | 内容 |",
        placeholder: "内容",
        lineStart: true,
      },
    },
    {
      label: "数学公式",
      icon: Sigma,
      template: { before: "$$", after: "$$", placeholder: "E = mc^2" },
    },
  ] satisfies ReadonlyArray<{
    label: string;
    icon: typeof Bold;
    template: InsertTemplate;
  }>;

  return (
    <VStack
      gap={0}
      className={`markdown-editor ${error ? "markdown-editor--error" : ""} ${className}`.trim()}
      style={{ "--md-editor-min-height": `${minHeight}px` } as CSSProperties}
      onDragEnter={(event) => {
        event.preventDefault();
        if (
          !disabled &&
          mode !== "preview" &&
          event.dataTransfer.types.includes("Files")
        )
          setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <VStack gap={0} className="markdown-editor__shell">
        <HStack
          gap={2}
          align="start"
          justify={mode === "preview" ? "end" : "between"}
          className="markdown-editor__topbar"
        >
          {mode !== "preview" && (
            <HStack
              gap={0.5}
              align="center"
              wrap="wrap"
              className="markdown-editor__toolbar"
              role="toolbar"
              aria-label="Markdown 格式工具"
              onMouseDown={(event) => event.preventDefault()}
            >
              <IconButton
                variant="ghost"
                size="sm"
                label="撤销"
                icon={<Undo2 size={16} aria-hidden="true" />}
                isDisabled={disabled || !historyAvailability.canUndo}
                onClick={() => {
                  rememberPositionBeforeToolbarAction();
                  restoreHistory("undo");
                }}
              />
              <IconButton
                variant="ghost"
                size="sm"
                label="重做"
                icon={<Redo2 size={16} aria-hidden="true" />}
                isDisabled={disabled || !historyAvailability.canRedo}
                onClick={() => {
                  rememberPositionBeforeToolbarAction();
                  restoreHistory("redo");
                }}
              />
              <Divider
                orientation="vertical"
                className="markdown-editor__separator"
              />
              {toolbar.map(({ label, icon: ToolbarIcon, template }) => (
                <IconButton
                  key={label}
                  variant="ghost"
                  size="sm"
                  label={label}
                  icon={<ToolbarIcon size={16} aria-hidden="true" />}
                  isDisabled={disabled}
                  onClick={() => {
                    rememberPositionBeforeToolbarAction();
                    applyTemplate(template);
                  }}
                />
              ))}
              <Divider
                orientation="vertical"
                className="markdown-editor__separator"
              />
              <IconButton
                variant="ghost"
                size="sm"
                label="上传图片"
                icon={<ImagePlus size={16} aria-hidden="true" />}
                isDisabled={disabled}
                onClick={chooseImages}
              />
              <IconButton
                variant="ghost"
                size="sm"
                label="从附件库选择"
                icon={<Library size={16} aria-hidden="true" />}
                isDisabled={disabled}
                onClick={() => setPickerOpen(true)}
              />
            </HStack>
          )}

          <SegmentedControl
            value={mode}
            onChange={(value) => setMode(value as EditorMode)}
            label="编辑器视图"
            size="sm"
          >
            <SegmentedControlItem
              value="edit"
              label="编辑"
              icon={<Pencil size={14} aria-hidden="true" />}
            />
            <SegmentedControlItem
              value="split"
              label="分栏"
              icon={<Columns2 size={14} aria-hidden="true" />}
            />
            <SegmentedControlItem
              value="preview"
              label="预览"
              icon={<Eye size={14} aria-hidden="true" />}
            />
          </SegmentedControl>
        </HStack>

        <VStack
          gap={0}
          className={`markdown-editor__workspace markdown-editor__workspace--${mode}`}
        >
          {mode !== "preview" ? (
            <VStack
              gap={0}
              className="markdown-editor__pane markdown-editor__edit-pane"
            >
              <textarea
                ref={textareaRef}
                id={id}
                value={value}
                placeholder={placeholder}
                disabled={disabled}
                required={required}
                aria-label={ariaLabel}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                spellCheck="true"
                onSelect={(event) =>
                  rememberEditorPosition(event.currentTarget)
                }
                onKeyUp={(event) => rememberEditorPosition(event.currentTarget)}
                onScroll={(event) =>
                  rememberEditorPosition(event.currentTarget)
                }
                onBlur={(event) => rememberEditorPosition(event.currentTarget)}
                onChange={(event) => {
                  const textarea = event.currentTarget;
                  commitContent(
                    textarea.value,
                    "typing",
                    textarea.selectionStart,
                    textarea.selectionEnd,
                    textarea.scrollTop,
                  );
                }}
                onPaste={handlePaste}
                onKeyDown={handleKeyDown}
              />
            </VStack>
          ) : null}
          {mode !== "edit" ? (
            <VStack
              gap={0}
              className="markdown-editor__pane markdown-editor__preview-pane"
              aria-label="Markdown 预览"
            >
              {value.trim() ? (
                <Suspense fallback={<LoadingState compact />}>
                  <MarkdownPreview value={value} />
                </Suspense>
              ) : (
                <Text color="secondary">暂无可预览内容</Text>
              )}
            </VStack>
          ) : null}
        </VStack>

        <HStack
          gap={3}
          justify="end"
          align="center"
          wrap="wrap"
          className="markdown-editor__footer"
        >
          {dirty || value ? (
            <Text
              type="supporting"
              className={dirty ? "markdown-editor__dirty" : undefined}
            >
              {dirty ? "正文有未保存更改" : "正文已保存"}
            </Text>
          ) : null}
          <Text type="supporting">{value.length.toLocaleString()} 字符</Text>
          <Text type="supporting">
            {value.trim()
              ? value.trim().split(/\s+/u).length.toLocaleString()
              : 0}{" "}
            词
          </Text>
        </HStack>
      </VStack>

      {error ? (
        <Text
          id={`${id}-error`}
          type="supporting"
          color="accent"
          className="markdown-editor__error"
          role="alert"
        >
          {error}
        </Text>
      ) : null}

      {uploadTasks.length > 0 ? (
        <VStack
          as="aside"
          gap={0}
          className="markdown-editor__uploads"
          aria-label="图片上传队列"
        >
          <HStack
            gap={2}
            justify="between"
            align="center"
            className="markdown-editor__uploads-title"
          >
            <Text weight="semibold">
              <UploadCloud size={16} aria-hidden="true" /> 图片上传
            </Text>
            <Text type="supporting">{uploadTasks.length} 项</Text>
          </HStack>
          {uploadTasks.map((task) => (
            <VStack
              gap={2}
              key={task.id}
              className="markdown-editor__upload-item"
            >
              <HStack
                gap={2}
                align="center"
                className="markdown-editor__upload-row"
              >
                <TextInput
                  label="上传文件名"
                  isLabelHidden
                  size="sm"
                  value={task.draftName}
                  isDisabled={task.status === "uploading"}
                  onChange={(value) =>
                    setTask(task.id, (current) => ({
                      ...current,
                      draftName: value,
                    }))
                  }
                  width={190}
                />
                {task.status === "preparing" ? (
                  <Button size="sm" onClick={() => void startUpload(task)}>
                    上传
                  </Button>
                ) : task.status === "failed" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void startUpload(task)}
                  >
                    重试
                  </Button>
                ) : (
                  <Text type="supporting">上传中…</Text>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  title="取消上传"
                  aria-label="取消上传"
                  onClick={() => cancelTask(task.id)}
                >
                  <X size={16} aria-hidden="true" />
                </Button>
              </HStack>
              {task.status === "uploading" ? (
                <ProgressBar
                  label={`上传进度 ${task.progress}%`}
                  isLabelHidden
                  value={task.progress}
                  max={100}
                  hasValueLabel
                  variant="accent"
                />
              ) : null}
              {task.error ? (
                <Text type="supporting" color="accent">
                  {task.error}
                </Text>
              ) : null}
            </VStack>
          ))}
        </VStack>
      ) : null}

      {dragging ? (
        <VStack gap={2} align="center" className="markdown-editor__dropzone">
          <UploadCloud size={34} aria-hidden="true" />
          <Text weight="semibold">松开即可上传并插入图片</Text>
        </VStack>
      ) : null}

      <VStack gap={0} className="sr-only" role="status" aria-live="polite">
        {announcement}
      </VStack>

      {pickerOpen && (
        <AttachmentPicker
          onClose={() => setPickerOpen(false)}
          onSelect={selectAttachment}
        />
      )}
    </VStack>
  );
}
