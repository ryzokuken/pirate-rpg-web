export function appendNarrative(text: string, style: 'normal' | 'event' | 'dim' = 'normal'): void {
  const el = document.querySelector('#narrative');
  if (!el) return;
  const div = document.createElement('div');
  div.className = 'narrative-line' + (style !== 'normal' ? ` ${style}` : '');
  div.textContent = text;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}

export function renderLog(lines: string[]): void {
  const el = document.querySelector('#narrative');
  if (!el) return;
  el.replaceChildren();
  for (const line of lines) {
    appendNarrative(line, line.startsWith('—') ? 'dim' : 'normal');
  }
}
