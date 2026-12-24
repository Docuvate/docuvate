// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Some components focus their input when they appear. On a documentation page that would scroll to an
 * example nobody has reached yet, so until the first click or key press they do not (see below). */
const query = new URLSearchParams(location.search);
const onPage = query.get('viewMode') === 'docs';
// An example in a frame of its own (page.js). Its keyboard steps need the focus, but not the scrolling.
const inFrame = query.get('example') === '1';

if (onPage || inFrame) {
  const { focus } = HTMLElement.prototype;
  HTMLElement.prototype.focus = function (options) {
    if (inFrame) focus.call(this, { ...options, preventScroll: true });
  };
  const restore = (event) => {
    if (!event.isTrusted) return;
    HTMLElement.prototype.focus = focus;
    for (const type of ['pointerdown', 'keydown']) window.removeEventListener(type, restore, true);
  };
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, restore, true);
}
