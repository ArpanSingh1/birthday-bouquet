// Reads the names, relationship (it picks the song) and letter out of a personal link made by create.html.
// They sit after the # in the address, a part that browsers never send to the server.
(() => {
  try { if (parent !== window && parent.Gift) { window.Gift = parent.Gift; return; } } catch { /* opened as a file */ }
  const LIMITS = { to: 24, from: 24, who: 12, letter: 1500 };
  const clean = data => Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => {
    const text = typeof data?.[key] === 'string' ? data[key].replace(/\r/g, '') : '';
    return [key, [...(key === 'letter' ? text : text.replace(/\s+/g, ' '))].slice(0, max).join('').trim()];
  }));
  const encode = data => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(clean(data))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = code => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { return {}; } };
  const read = () => clean(decode((/^#g=([\w-]+)/.exec(location.hash) || [])[1] || ''));
  // Letters that must stay joined (Hindi, Arabic...) are kept as one piece when a title is written letter by letter.
  const pieces = text => /^[\u0000-\u024f]*$/.test(text) ? [...text] : [text];
  window.Gift = { ...read(), LIMITS, encode, pieces };
  addEventListener('hashchange', () => { if (/^#g=/.test(location.hash)) location.reload(); });
  if (location.protocol === 'file:' && location.hash) addEventListener('DOMContentLoaded', () => document.querySelectorAll('a[href$=".html"]:not([href="create.html"])').forEach(a => { a.href += location.hash; }));
})();
