import {
  useEffect,
  useState,
  type ImgHTMLAttributes,
  type ReactNode,
} from "react";
import { ImageOff } from "lucide-react";
import { authTokenStorage } from "../api/admin/client";
import { localAttachmentURL } from "./attachmentURL";

interface AttachmentImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> {
  src?: string;
  fallback?: ReactNode;
}

export function AttachmentImage({ src, ...props }: AttachmentImageProps) {
  if (!src) return null;
  return <Preview key={src} src={src} {...props} />;
}

function Preview({
  src,
  alt,
  fallback,
  ...props
}: AttachmentImageProps & { src: string }) {
  const url = localAttachmentURL(src, window.location.href);
  const [objectURL, setObjectURL] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    let blobURL: string | undefined;
    async function load(path: string) {
      try {
        const token = authTokenStorage.get();
        const response = await fetch(path, {
          signal: controller.signal,
          mode: "same-origin",
          redirect: "error",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!response.ok) throw new Error("附件图片加载失败");
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        blobURL = URL.createObjectURL(blob);
        setObjectURL(blobURL);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load(url);
    return () => {
      controller.abort();
      if (blobURL) URL.revokeObjectURL(blobURL);
    };
  }, [url]);
  if (failed)
    return fallback ?? <ImageOff aria-label={alt || "图片无法加载"} />;
  if (url && !objectURL) return null;
  return (
    <img
      {...props}
      src={url ? objectURL : src}
      alt={alt ?? ""}
      onError={(event) => {
        setFailed(true);
        props.onError?.(event);
      }}
    />
  );
}
