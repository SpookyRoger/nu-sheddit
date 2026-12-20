// Serialize preference writes from extension contexts.
if (typeof importScripts === 'function') importScripts('settings.js');

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== SHD.preferences.MESSAGE || sender.id !== chrome.runtime.id) return false;
  SHD.preferences.write(message.key, message.value).then(
    () => respond({ ok: true }),
    error => respond({ ok: false, error: error.message })
  );
  return true;
});
