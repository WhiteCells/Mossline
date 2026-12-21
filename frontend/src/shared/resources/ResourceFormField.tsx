import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import type { FormValue, ResourceField } from "./resourceTypes";

interface ResourceFormFieldProps {
  field: ResourceField;
  value: FormValue | undefined;
  error?: string;
  onChange: (value: FormValue) => void;
}

export function ResourceFormField({
  field,
  value,
  error,
  onChange,
}: ResourceFormFieldProps) {
  const textValue = String(value ?? "");
  const status = error ? { type: "error" as const, message: error } : undefined;

  function renderInput() {
    switch (field.type) {
      case "textarea":
        return (
          <TextArea
            label={field.label}
            value={textValue}
            onChange={(next) => onChange(next)}
            isRequired={field.required}
            description={field.hint}
            status={status}
            rows={4}
            width="100%"
          />
        );
      case "select":
        return (
          <Selector
            label={field.label}
            value={textValue}
            options={field.options ?? []}
            onChange={(next) => onChange(next ?? "")}
            isRequired={field.required}
            description={field.hint}
            status={status}
            width="100%"
          />
        );
      case "checkbox":
        return (
          <Switch
            label={field.label}
            value={Boolean(value)}
            onChange={(checked) => onChange(checked)}
            description={field.hint}
            status={status}
            width="100%"
          />
        );
      default: {
        const type =
          field.type === "email"
            ? "email"
            : field.type === "url"
              ? "url"
              : "text";
        return (
          <TextInput
            label={field.label}
            type={type}
            inputMode={field.type === "number" ? "numeric" : undefined}
            placeholder={field.placeholder}
            value={textValue}
            onChange={(next) =>
              onChange(field.type === "number" ? Number(next) : next)
            }
            isRequired={field.required}
            description={field.hint}
            status={status}
            width="100%"
          />
        );
      }
    }
  }

  return (
    <VStack gap={0} className={field.full ? "field--full" : undefined}>
      {renderInput()}
    </VStack>
  );
}
