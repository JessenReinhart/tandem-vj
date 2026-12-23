import { showToast } from '../components/toast.js';

export function copyTextToClipboard(text, successMsg) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok) { showToast(successMsg); return true; }
  } catch {}
  showToast('Copy failed — select manually');
  return false;
}
