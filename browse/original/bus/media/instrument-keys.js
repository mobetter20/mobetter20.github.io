(() => {
  const controls = [...document.querySelectorAll('.qf, .tc, .distortion, #reset')];
  const selected = '.active, .sel-on, .sel-warn, .sel-alert';

  function syncPressed() {
    for (const control of controls) {
      if (control.id !== 'reset') {
        control.setAttribute('aria-pressed', String(control.matches(selected)));
      }
    }
  }

  for (const control of controls) {
    control.setAttribute('role', 'button');
    control.tabIndex = 0;
    control.addEventListener('keydown', event => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (!event.repeat) control.click();
    });
  }
  // A choice can deselect its siblings; the original click handlers run first.
  document.addEventListener('click', syncPressed);
  syncPressed();
})();
