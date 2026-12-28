import { useRef } from "react";
import { Upload } from "lucide-react";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { Button, type ButtonSize } from "./Button";

export interface FileUploadButtonProps {
  label: string;
  accept?: string;
  isMultiple?: boolean;
  isDisabled?: boolean;
  isLoading?: boolean;
  size?: ButtonSize;
  onFiles: (files: File[] | null) => void;
}

/** 用共享 Button 触发原生文件选择器，保证上传入口与其他操作按钮一致。 */
export function FileUploadButton({
  label,
  accept,
  isMultiple = false,
  isDisabled = false,
  isLoading = false,
  size = "md",
  onFiles,
}: FileUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <VisuallyHidden as="span">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={isMultiple}
          disabled={isDisabled || isLoading}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const files = event.currentTarget.files;
            onFiles(files?.length ? Array.from(files) : null);
            event.currentTarget.value = "";
          }}
        />
      </VisuallyHidden>
      <Button
        size={size}
        leftIcon={<Upload aria-hidden="true" />}
        disabled={isDisabled}
        loading={isLoading}
        onClick={() => inputRef.current?.click()}
      >
        {label}
      </Button>
    </>
  );
}
