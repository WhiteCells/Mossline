import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Button as AstryxButton } from "@astryxdesign/core/Button";
import { Link } from "react-router-dom";
import { publicHomeUrl } from "../utils/publicSite";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variantMap = {
  primary: "primary",
  secondary: "secondary",
  outline: "secondary",
  ghost: "ghost",
  danger: "destructive",
} as const;

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
}

/** 兼容现有调用的 Astryx Button 封装，统一变体、加载态和图标按钮行为。 */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  leftIcon,
  rightIcon,
  className,
  disabled,
  children,
  type = "button",
  title,
  ...props
}: ButtonProps) {
  const iconOnly = size === "icon";
  const label =
    typeof children === "string"
      ? children
      : (props["aria-label"] ?? title ?? "");
  return (
    <AstryxButton
      {...props}
      label={label}
      type={type}
      variant={variantMap[variant]}
      size={iconOnly ? "md" : size}
      isIconOnly={iconOnly}
      icon={iconOnly ? (children ?? leftIcon) : leftIcon}
      endContent={iconOnly ? undefined : rightIcon}
      isLoading={loading}
      isDisabled={disabled}
      tooltip={title}
      className={className}
    >
      {!iconOnly && typeof children !== "string" ? children : undefined}
    </AstryxButton>
  );
}

export interface LinkButtonProps {
  to?: string;
  href?: string;
  target?: string;
  rel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

/** 使用 Astryx Button 渲染站内或站外链接，站内自动走 React Router。 */
export function LinkButton({
  to,
  href,
  target,
  rel,
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  children,
  className,
  onClick,
}: LinkButtonProps) {
  const destination = href === "/" ? publicHomeUrl() : (href ?? to ?? "");
  const isInternal = Boolean(to && !href && !target);
  const label = typeof children === "string" ? children : "";
  const iconOnly = size === "icon";
  return (
    <AstryxButton
      label={label}
      href={destination}
      as={isInternal ? Link : "a"}
      target={target}
      rel={target === "_blank" ? (rel ?? "noreferrer") : rel}
      variant={variantMap[variant]}
      size={iconOnly ? "md" : size}
      isIconOnly={iconOnly}
      tooltip={iconOnly ? label : undefined}
      icon={leftIcon}
      endContent={rightIcon}
      className={className}
      onClick={onClick}
    >
      {typeof children !== "string" ? children : undefined}
    </AstryxButton>
  );
}
