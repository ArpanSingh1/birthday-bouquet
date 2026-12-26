// Reads the names, relationship (it picks the song) and letter out of a personal link made by create.html.
// They sit after the # in the address, a part that browsers never send to the server.
(() => {
  try { if (parent !== window && parent.Gift) { window.Gift = parent.Gift; return; } } catch { /* opened as a file */ }
  const LIMITS = { to: 24, from: 24, who: 12, letter: 1500 };
  const clean = data => Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => {
    const text = typeof data?.[key] === 'string' ? data[key].replace(/\r/g, '') : '';
    return [key, [...(key === 'letter' ? text : text.replace(/\s+/g, ' '))].slice(0, max).join('').trim()];
  }));
  const pack = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = code => Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const toBytes = text => new TextEncoder().encode(text), toText = bytes => new TextDecoder().decode(bytes);
  const encode = data => pack(toBytes(JSON.stringify(clean(data))));
  const decode = code => { try { return JSON.parse(toText(unpack(code))); } catch { return {}; } };

  // Locked links look like #s=question.data. The question can be read by anyone; names and letter are encrypted
  // (AES-GCM) with a key made from the answer. The answer is never stored. Slow key-making makes guessing slow.
  const HINT = 80, same = answer => answer.normalize('NFKC').toLowerCase().replace(/[\s.,!?'’"-]+/g, '');
  const keyFor = async (answer, salt, use) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    await crypto.subtle.importKey('raw', toBytes(same(answer)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [use]);
  async function lock(data, question, answer) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const secret = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(answer, salt, 'encrypt'), toBytes(JSON.stringify(clean(data)))));
    return pack(toBytes(question.trim().slice(0, HINT))) + '.' + pack([...salt, ...iv, ...secret]);
  }
  const locked = /^#s=([\w-]*)\.([\w-]+)$/.exec(location.hash);
  let question = ''; if (locked) try { question = toText(unpack(locked[1])).slice(0, HINT); } catch { /* no question */ }
  async function open(answer) {                                 // true when the answer was right
    try {
      const all = unpack(locked[2]), key = await keyFor(answer, all.slice(0, 16), 'decrypt');
      Object.assign(window.Gift, clean(JSON.parse(toText(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(16, 28) }, key, all.slice(28))))), { locked: false });
      return true;
    } catch { return false; }
  }
  const read = () => clean(decode((/^#g=([\w-]+)/.exec(location.hash) || [])[1] || ''));
  // Letters that must stay joined (Hindi, Arabic...) are kept as one piece when a title is written letter by letter.
  const pieces = text => /^[\u0000-\u024f]*$/.test(text) ? [...text] : [text];
  window.Gift = { ...read(), LIMITS, HINT, encode, pieces, lock, open, question, same, locked: Boolean(locked) };
  addEventListener('hashchange', () => { if (/^#[gs]=/.test(location.hash)) location.reload(); });
  if (location.protocol === 'file:' && location.hash) addEventListener('DOMContentLoaded', () => document.querySelectorAll('a[href$=".html"]:not([href="create.html"])').forEach(a => { a.href += location.hash; }));
})();
