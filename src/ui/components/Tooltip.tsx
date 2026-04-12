import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

interface TooltipProps {
  text: string;
  children: ComponentChildren;
}

export function Tooltip({ text, children }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      class="tooltip-anchor"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      tabIndex={0}
    >
      {children}
      {visible && (
        <span class="tooltip-bubble" role="tooltip">
          {text}
        </span>
      )}
    </span>
  );
}
