(function () {
  'use strict';
  const L = window.Logic;
  const COLORS = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#3ddc84', '#14b8a6', '#4cc9f0', '#4361ee', '#9d4edd', '#ff8fd8', '#a47148', '#b8c0d0', '#8ac926'];
  const MARKS = '●▲■◆★✚♥♣☀☂♪✿';
  const AWARDS = [
    ['first', 'First pour', 'Finish a level', s => count(s) >= 1],
    ['ten', 'Warming up', 'Finish 10 levels', s => count(s) >= 10],
    ['fifty', 'Flow state', 'Finish 50 levels', s => count(s) >= 50],
    ['all', 'Master sorter', 'Finish all 150 levels', s => count(s) >= L.TOTAL],
    ['expert', 'Expert hands', 'Finish an Expert level', s => Object.keys(s.done).some(n => +n > 115)],
    ['clean', 'No second thoughts', 'Win without undo or hint', s => s.clean],
    ['daily', 'Daily ritual', 'Finish a daily puzzle', s => s.days.length >= 1],
    ['streak', 'Three in a row', 'Finish dailies 3 days running', s => s.streak >= 3]
  ];
  const KEY = 'colorflow.v1';
  const fresh = () => ({ done: {}, days: [], streak: 0, clean: false, awards: [], sound: true, theme: 'dark', current: null });
  let store = fresh();
  try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* storage blocked or corrupt */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* storage blocked */ } };
  const count = s => Object.keys(s.done).length;
  const $ = s => document.querySelector(s);
  const unlocked = n => n === 1 || !!store.done[n] || !!store.done[n - 1];
  const nextLevel = () => { for (let n = 1; n <= L.TOTAL; n++) if (!store.done[n]) return n; return L.TOTAL; };
  const dateKey = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };

  let game = null, selected = null, busy = false, audio = null;

  function tone(freqs, step = 0.08) {
    if (!store.sound) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio = audio || new AC();
    if (audio.state === 'suspended') audio.resume();
    freqs.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * step;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.3, t + step);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + step * 1.6);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + step * 1.7);
    });
  }

  function show(id) {
    document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
    closeModal();
  }
  function modal(html) { $('.card').innerHTML = html; $('#modal').hidden = false; const b = $('.card button'); if (b) b.focus(); }
  function closeModal() { $('#modal').hidden = true; }
  const btn = (act, label, cls = '') => `<button class="btn ${cls}" data-act="${act}">${label}</button>`;

  function start(id) {
    const daily = typeof id === 'string';
    const saved = store.current;
    if (saved && saved.id === id) game = saved;
    else {
      const board = daily ? L.generate(8, +id.split('-').map(p => p.padStart(2, '0')).join('')) : L.level(id);
      game = { id, initial: board, tubes: board, history: [], moves: 0, helped: false };
    }
    store.current = game; save();
    selected = null; busy = false;
    show('game');
    $('#title').textContent = daily ? 'Daily puzzle' : 'Level ' + id;
    $('#msg').textContent = 'Tap a tube, then tap where to pour.';
    build(); render(); fit();
  }

  function build() {
    $('#board').replaceChildren(...game.tubes.map((_, i) => {
      const b = document.createElement('button');
      b.className = 'tube';
      b.dataset.tube = i;
      b.innerHTML = '<i></i>'.repeat(L.CAP);
      return b;
    }));
  }

  function render() {
    game.tubes.forEach((t, i) => {
      const el = $('#board').children[i];
      [...el.children].forEach((seg, j) => {
        const c = t[j];
        seg.classList.toggle('on', c !== undefined);
        if (c !== undefined) { seg.style.background = COLORS[c]; seg.textContent = MARKS[c]; }
      });
      el.classList.toggle('sel', selected === i);
      el.classList.toggle('full', L.complete(t));
      el.setAttribute('aria-label', `Tube ${i + 1}: ${t.length ? t.map(c => MARKS[c]).join(' ') + ' from bottom' : 'empty'}`);
    });
    const colors = game.tubes.length - 2, done = game.tubes.filter(L.complete).length;
    const stage = typeof game.id === 'string' ? game.id : L.stageFor(game.id);
    $('#sub').textContent = `${stage}, ${done}/${colors} sorted, ${game.moves} moves`;
    $('#doneBar').style.width = (done / colors * 100) + '%';
    $('[data-act=undo]').disabled = !game.history.length;
    $('#soundBtn').textContent = store.sound ? 'Sound on' : 'Sound off';
  }

  /* Choose the largest tube width that fits the board in 1 to 3 rows. */
  function fit() {
    const board = $('#board');
    if (!game || !board.clientWidth) return;
    let best = 0;
    for (let rows = 1; rows <= 3; rows++) {
      const per = Math.ceil(game.tubes.length / rows);
      const w = Math.min(board.clientWidth / (per * 1.42), (board.clientHeight - 24) / (rows * 4.15));
      best = Math.max(best, w);
    }
    board.style.setProperty('--w', Math.max(22, Math.min(68, Math.floor(best))) + 'px');
  }

  function reject(i) {
    const el = $('#board').children[i];
    el.classList.remove('no'); void el.offsetWidth; el.classList.add('no');
    tone([140]);
  }

  function tap(i) {
    if (busy) return;
    $('#board').querySelectorAll('.hint').forEach(e => e.classList.remove('hint'));
    if (selected === null) {
      if (game.tubes[i].length) { selected = i; tone([420]); }
    } else if (selected === i) selected = null;
    else if (L.canPour(game.tubes, selected, i)) return animate(selected, i);
    else { reject(i); selected = game.tubes[i].length ? i : null; $('#msg').textContent = 'Colors must match, and the tube needs space.'; }
    render();
  }

  function animate(a, b) {
    busy = true; selected = null;
    const from = $('#board').children[a], to = $('#board').children[b];
    const p = from.getBoundingClientRect(), q = to.getBoundingClientRect();
    const dir = q.left >= p.left ? 1 : -1;
    const dx = q.left - p.left - dir * p.height * 0.42, dy = q.top - p.top - p.height * 0.55;
    from.classList.remove('sel');
    from.style.zIndex = 5;
    from.style.transform = `translate(${dx}px,${dy}px) rotate(${dir * 68}deg)`;
    const session = game;
    setTimeout(() => {
      if (game !== session) return;
      const stream = document.createElement('div');
      stream.className = 'stream';
      const y = q.top - p.height * 0.2;
      Object.assign(stream.style, { left: q.left + q.width / 2 - 3 + 'px', top: y + 'px', height: q.bottom - y - 8 + 'px', background: COLORS[game.tubes[a][game.tubes[a].length - 1]] });
      document.body.append(stream);
      game.history.push(game.tubes);
      game.tubes = L.pour(game.tubes, a, b);
      game.moves++;
      save(); render(); tone([300, 360, 430, 500], 0.07);
      setTimeout(() => {
        stream.remove();
        from.style.transform = ''; from.style.zIndex = '';
        if (game !== session) return;
        busy = false;
        $('#msg').textContent = '';
        if (L.complete(game.tubes[b])) tone([660, 880, 1100]);
        if (L.solved(game.tubes)) win();
      }, 320);
    }, 260);
  }

  function win() {
    const daily = typeof game.id === 'string';
    if (daily) {
      if (!store.days.includes(game.id)) {
        store.streak = store.days.includes(dateKey(-1)) ? store.streak + 1 : 1;
        store.days.push(game.id);
      }
    } else store.done[game.id] = Math.min(store.done[game.id] || Infinity, game.moves);
    if (!game.helped) store.clean = true;
    const earned = AWARDS.filter(x => !store.awards.includes(x[0]) && x[3](store));
    store.awards.push(...earned.map(x => x[0]));
    store.current = null; save();
    tone([523, 659, 784, 1047], 0.13);
    for (let i = 0; i < 80; i++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      c.style.cssText = `left:${Math.random() * 100}%;background:${COLORS[i % 12]};animation-delay:${Math.random() * 0.6}s`;
      document.body.append(c);
      setTimeout(() => c.remove(), 3200);
    }
    const more = !daily && game.id < L.TOTAL;
    modal(`<div class="stars">★★★</div><h2>${daily ? 'Daily puzzle solved' : 'Level complete'}</h2><p>${game.moves} moves${daily ? `, ${store.streak}-day streak` : ''}</p>${earned.map(x => `<p>Award unlocked: ${x[1]}</p>`).join('')}${more ? btn('next', 'Next level', 'primary') : ''}${btn('levels', 'Choose a level')}${btn('home', 'Home')}`);
  }

  function levels() {
    const grid = $('#grid');
    grid.replaceChildren();
    for (let n = 1; n <= L.TOTAL; n++) {
      if (n === 1 || L.stageFor(n) !== L.stageFor(n - 1)) grid.insertAdjacentHTML('beforeend', `<h3>${L.stageFor(n)}</h3>`);
      grid.insertAdjacentHTML('beforeend', `<button class="btn ${store.done[n] ? 'done' : ''}" data-level="${n}" ${unlocked(n) ? '' : 'disabled'} aria-label="Level ${n}${unlocked(n) ? '' : ', locked'}">${unlocked(n) ? n : '🔒'}</button>`);
    }
    $('#progress').textContent = `${count(store)} / ${L.TOTAL}`;
    $('#progressBar').style.width = (count(store) / L.TOTAL * 100) + '%';
    show('levels');
  }

  function settings() {
    modal(`<h2>Settings</h2>${btn('sound', store.sound ? 'Sound on' : 'Sound off')}${btn('theme', store.theme === 'dark' ? 'Use light theme' : 'Use dark theme')}${btn('close', 'Done', 'primary')}`);
  }
  const applyTheme = () => { document.documentElement.dataset.theme = store.theme; };

  const actions = {
    play: () => start(store.current ? store.current.id : nextLevel()),
    daily: () => start(dateKey()),
    next: () => start(game.id + 1),
    levels,
    home: () => show('home'),
    close: closeModal,
    pause: () => modal(`<h2>Paused</h2>${btn('close', 'Resume', 'primary')}${btn('restart', 'Restart')}${btn('settings', 'Settings')}${btn('home', 'Home')}`),
    awards: () => modal(`<h2>Awards</h2><ul>${AWARDS.map(x => `<li class="${store.awards.includes(x[0]) ? '' : 'locked'}"><b>${x[1]}</b><br>${x[2]}</li>`).join('')}</ul>${btn('close', 'Done')}`),
    settings,
    theme: () => { store.theme = store.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); settings(); },
    sound: () => { store.sound = !store.sound; save(); tone([600]); if (game) render(); if (!$('#modal').hidden) settings(); },
    undo: () => {
      if (busy || !game.history.length) return;
      game.tubes = game.history.pop(); game.moves--; game.helped = true;
      selected = null; save(); render(); tone([260]);
    },
    restart: () => {
      if (busy) return;
      Object.assign(game, { tubes: game.initial, history: [], moves: 0, helped: false });
      store.current = game; selected = null; save(); closeModal(); render();
    },
    hint: () => {
      if (busy) return;
      const path = L.solve(game.tubes);
      if (!path || !path.length) { $('#msg').textContent = 'No solution found from here. Undo a few moves or restart.'; return; }
      const [a, b] = path[0];
      game.helped = true; selected = null; save(); render();
      [a, b].forEach(i => { const el = $('#board').children[i]; el.classList.remove('hint'); void el.offsetWidth; el.classList.add('hint'); });
      $('#msg').textContent = `Pour tube ${a + 1} into tube ${b + 1}.`;
    }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    if (el.dataset.tube !== undefined) tap(+el.dataset.tube);
    else if (el.dataset.level) start(+el.dataset.level);
    else actions[el.dataset.act]();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (game && L.solved(game.tubes))) return;
    if (!$('#modal').hidden) closeModal(); else if (!$('#game').hidden) actions.pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !$('#game').hidden && $('#modal').hidden) actions.pause();
  });
  window.addEventListener('resize', fit);
  applyTheme();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
