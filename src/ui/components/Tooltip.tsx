import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';

interface TooltipProps {
  text: string;
  children: ComponentChildren;
}

export function Tooltip({ text, children }: TooltipProps) {
  const visible = signal(false);

  return (
    <span
      class="tooltip-anchor"
      onMouseEnter={() => {
        visible.value = true;
      }}
      onMouseLeave={() => {
        visible.value = false;
      }}
      onFocus={() => {
        visible.value = true;
      }}
      onBlur={() => {
        visible.value = false;
      }}
      tabIndex={0}
    >
      {children}
      {visible.value && (
        <span class="tooltip-bubble" role="tooltip">
          {text}
        </span>
      )}
    </span>
  );
}
