import { type KeyboardEvent, useState } from "react";

type NumericTextInputProps = {
  id?: string;
  ariaLabel?: string;
  className: string;
  inputMode?: "decimal" | "numeric";
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  onCancel: () => void;
  onFocus?: () => void;
};

export function NumericTextInput({
  id,
  ariaLabel,
  className,
  inputMode = "decimal",
  value,
  onChange,
  onCommit,
  onCancel,
  onFocus,
}: NumericTextInputProps) {
  const [isComposing, setIsComposing] = useState(false);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (isComposing || event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Enter") {
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      onCancel();
      event.currentTarget.blur();
    }
  }

  return (
    <input
      id={id}
      aria-label={ariaLabel}
      className={className}
      type="text"
      lang="en"
      inputMode={inputMode}
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onCompositionStart={() => setIsComposing(true)}
      onCompositionEnd={() => setIsComposing(false)}
      onFocus={onFocus}
      onBlur={() => {
        if (!isComposing) {
          onCommit();
        }
      }}
      onKeyDown={handleKeyDown}
    />
  );
}
