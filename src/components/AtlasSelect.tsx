import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

type Option = { value: string; label: string };

export function AtlasSelect({
  value,
  onValueChange,
  options,
  placeholder,
  ariaLabel,
  id,
  className = "wide-select",
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: Option[];
  placeholder: string;
  ariaLabel: string;
  id?: string;
  className?: string;
}) {
  return (
    <Select.Root value={value} onValueChange={onValueChange}>
      <Select.Trigger
        id={id}
        aria-label={ariaLabel}
        className={`atlas-select-trigger ${className}`}
        disabled={!options.length}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon className="atlas-select-icon">
          <ChevronDown size={15} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className="atlas-select-content"
          position="popper"
          sideOffset={6}
          collisionPadding={8}
        >
          <Select.ScrollUpButton className="atlas-select-scroll">
            <ChevronUp size={14} />
          </Select.ScrollUpButton>
          <Select.Viewport className="atlas-select-viewport">
            {options.map((option) => (
              <Select.Item
                className="atlas-select-item"
                key={option.value}
                value={option.value}
              >
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator className="atlas-select-check">
                  <Check size={14} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="atlas-select-scroll">
            <ChevronDown size={14} />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
