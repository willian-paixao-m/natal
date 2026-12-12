// Faz a página falar com o Firebase usando a mesma interface do banco do Claude.
(function () {
  var C = window.FIREBASE_CONFIG;
  if (!C || !C.apiKey || String(C.apiKey).indexOf('COLE') === 0 || !window.firebase) { if (!window.claude) window.claude = { use: async function () { return null; } }; return; }
  firebase.initializeApp(C);
  var auth = firebase.auth(), fs = firebase.firestore();
  var hosts = (window.HOST_EMAILS || []).map(function (e) { return String(e).toLowerCase(); });
  var isHost = function (u) { return !!u && !u.isAnonymous && hosts.indexOf(String(u.email || '').toLowerCase()) >= 0; };
  var ready = new Promise(function (res) {
    var off = auth.onAuthStateChanged(async function (u) {
      if (u) { off(); res(u); return; }
      try { await auth.signInAnonymously(); } catch (e) { off(); res(null); }
    });
  });
  var snap = function (s) { return { id: s.id, exists: s.exists, data: function () { return s.data(); } }; };
  var wrapDoc = function (r) {
    return {
      id: r.id, path: r.path,
      get: async function () { return snap(await r.get()); },
      set: function (d) { return r.set(d); },
      update: function (d) { return r.update(d); },
      delete: function () { return r.delete(); },
      acquire: async function () { return { acquired: true }; },
      onSnapshot: function (ok, err) { return r.onSnapshot(function (s) { ok(snap(s)); }, err || function () {}); }
    };
  };
  var wrapCol = function (c) {
    return {
      doc: function (id) { return wrapDoc(id ? c.doc(id) : c.doc()); },
      add: async function (d) { return wrapDoc(await c.add(d)); },
      onSnapshot: function (ok, err) { return c.onSnapshot(function (s) { ok({ docs: s.docs }); }, err || function () {}); }
    };
  };
  var db = { doc: function (p) { return wrapDoc(fs.doc(p)); }, collection: function (n) { return wrapCol(fs.collection(n)); } };
  window.claude = {
    use: async function (k) {
      var u = await ready;
      if (k === 'db') return u ? db : null;
      if (k === 'user') return { id: async function () { return u ? u.uid : null; }, canEdit: async function () { return isHost(u); }, isOwner: async function () { return isHost(u); }, can: async function () { return !!u; } };
      return null;
    }
  };
  ready.then(function (u) {
    var p = document.createElement('p');
    p.style.cssText = 'text-align:center;margin:28px 0 20px;font:600 12px "Josefin Sans",sans-serif;letter-spacing:.18em;text-transform:uppercase;opacity:.7';
    var a = document.createElement('a'); a.href = '#'; a.style.color = 'inherit';
    a.textContent = isHost(u) ? 'Anfitrião conectado · sair' : 'Sou anfitrião · entrar';
    a.onclick = async function (e) {
      e.preventDefault();
      try {
        if (isHost(u)) { await auth.signOut(); } else { await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); }
        location.reload();
      } catch (err) { alert('Não foi possível entrar: ' + (err && err.message ? err.message : err)); }
    };
    p.appendChild(a); document.body.appendChild(p);
  });
})();
