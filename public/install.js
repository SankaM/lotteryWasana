(() => {
  const button = document.querySelector('#installApp');
  const guide = document.querySelector('#installGuide');
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = matchMedia('(display-mode: standalone)');
  let promptEvent;
  let installed = false;
  function refresh() {
    button.hidden = installed || standalone.matches || !!navigator.standalone;
    if (button.hidden && guide.open) guide.close();
  }
  refresh();
  standalone.addEventListener?.('change', refresh);
  window.addEventListener('appinstalled', () => {
    installed = true;
    promptEvent = null;
    refresh();
  });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
  });
  button.addEventListener('click', async () => {
    if (promptEvent) {
      const event = promptEvent;
      promptEvent = null;
      try {
        await event.prompt();
        return;
      } catch { /* Show browser instructions if prompting is unavailable. */ }
    }
    guide.querySelector('p').textContent = ios
      ? 'Safari එකෙන් විවෘත කරන්න. Share → Add to Home Screen තෝරන්න. Open as Web App පෙනෙනවා නම් එය සක්‍රිය කර Add ඔබන්න.'
      : /Android/i.test(navigator.userAgent)
        ? 'Chrome එකෙන් විවෘත කරන්න. ⋮ → Add to Home screen → Install හෝ Create shortcut තෝරන්න.'
        : 'Chrome හෝ Edge මෙනුවෙන් Install app තෝරන්න. නැත්නම් ඔබේ දුරකථනයෙන් මෙම පිටුව විවෘත කරන්න.';
    guide.showModal();
  });
  guide.querySelector('button').addEventListener('click', () => guide.close());
})();
