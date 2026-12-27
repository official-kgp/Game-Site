const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
};

const disableImageDrag = (root: ParentNode | Element): void => {
  if (root instanceof HTMLImageElement) {
    root.draggable = false;
    root.setAttribute('draggable', 'false');
    return;
  }
  if ('querySelectorAll' in root) {
    root.querySelectorAll('img, picture, video').forEach((el) => {
      if (el instanceof HTMLElement) {
        el.draggable = false;
        el.setAttribute('draggable', 'false');
      }
    });
  }
};

export function installContentProtection(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const w = window as Window & { __contentProtectionInstalled?: boolean };
  if (w.__contentProtectionInstalled) return;
  w.__contentProtectionInstalled = true;

  disableImageDrag(document);
  if ('MutationObserver' in window) {
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) disableImageDrag(node);
        });
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  document.addEventListener('contextmenu', (event) => {
    if (!isEditableTarget(event.target)) event.preventDefault();
  }, true);

  document.addEventListener('dragstart', (event) => {
    if (!isEditableTarget(event.target)) event.preventDefault();
  }, true);

  document.addEventListener('selectstart', (event) => {
    if (!isEditableTarget(event.target)) event.preventDefault();
  }, true);

  document.addEventListener('copy', (event) => {
    if (!isEditableTarget(event.target)) event.preventDefault();
  }, true);

  document.addEventListener('cut', (event) => {
    if (!isEditableTarget(event.target)) event.preventDefault();
  }, true);
}
