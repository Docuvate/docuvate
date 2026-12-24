// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
const LABELS = {
  de: { copy: 'Kopieren', copied: 'Kopiert', toast: 'In die Zwischenablage kopiert' },
  en: { copy: 'Copy', copied: 'Copied', toast: 'Copied to the clipboard' },
};
const BUTTON = '.scalar-code-copy .copy-button';

/** Gives the copy buttons of the API reference the words of the site's own code block. */
export function observeScalarCopyButtons(root: HTMLElement, locale: 'de' | 'en'): () => void {
  const labels = LABELS[locale];
  const timers = new Map<Element, number>();
  const show = (button: Element, state: 'copy' | 'copied') => {
    const label = button.querySelector('span');
    if (label && label.textContent !== labels[state]) label.textContent = labels[state];
    button.setAttribute('data-state', state);
  };
  const label = () => {
    root.querySelectorAll(`${BUTTON}:not([data-state])`).forEach((button) => show(button, 'copy'));
    root.querySelectorAll('[data-sonner-toast] [data-title]').forEach((title) => {
      if (title.textContent === LABELS.en.toast && locale !== 'en')
        title.textContent = labels.toast;
    });
  };
  const onClick = (event: MouseEvent) => {
    const button = event.target instanceof Element && event.target.closest(BUTTON);
    if (!button) return;
    show(button, 'copied');
    window.clearTimeout(timers.get(button));
    timers.set(
      button,
      window.setTimeout(() => show(button, 'copy'), 2000)
    );
  };
  const observer = new MutationObserver(label);
  label();
  observer.observe(root, { childList: true, subtree: true });
  root.addEventListener('click', onClick);
  return () => {
    observer.disconnect();
    root.removeEventListener('click', onClick);
    timers.forEach((timer) => window.clearTimeout(timer));
  };
}
