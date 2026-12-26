/*
 * A page that opens with a password: its contents are in the page,
 * encrypted, and are put in place here once the password decrypts them.
 */
(function () {
  var sealed = JSON.parse(document.getElementById('sealed').textContent);
  var form = document.getElementById('unlock');
  var field = document.getElementById('password');
  var said = document.getElementById('unlockSaid');
  var button = form.querySelector('button');
  var KEPT = 'voxeloom-pending';

  function bytes(text) {
    return Uint8Array.from(atob(text), function (ch) { return ch.charCodeAt(0); });
  }

  function open(password) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
      .then(function (raw) {
        return crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: bytes(sealed.salt), iterations: sealed.rounds},
          raw, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
      })
      .then(function (key) { return crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes(sealed.iv)}, key, bytes(sealed.data)); })
      .then(function (plain) { return JSON.parse(new TextDecoder().decode(plain)); });
  }

  function show(page) {
    document.querySelector('main').innerHTML = page.main;
    var held = document.createElement('template');
    held.innerHTML = page.scripts;
    held.content.querySelectorAll('script').forEach(function (old) {
      var fresh = document.createElement('script');
      if (old.src) { fresh.async = false; fresh.src = old.getAttribute('src'); } else fresh.textContent = old.textContent;
      document.body.appendChild(fresh);
    });
    window.scrollTo(0, 0);
  }

  function keep(password) { try { sessionStorage.setItem(KEPT, password); } catch (e) { /* asked again next time */ } }
  function kept() { try { return sessionStorage.getItem(KEPT); } catch (e) { return null; } }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var password = field.value.trim();
    if (!password || button.disabled) return;
    button.disabled = true;
    said.textContent = 'Opening…';
    open(password).then(function (page) { keep(password); show(page); }, function () {
      button.disabled = false;
      said.textContent = 'That password did not open the page. Please try again.';
      field.select();
    });
  });

  // Opened once, the other pages open too until the browser tab is closed.
  if (kept()) open(kept()).then(show, function () {});
})();
