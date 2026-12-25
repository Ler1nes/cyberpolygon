(function () {
  'use strict';

  // ===== Флаги (в Base64, чтобы ответы не лежали в JS открытым текстом) =====
  const FLAGS_B64 = {
    1: 'RkxBR3todG1sX2NvbW1lbnRfbWFzdGVyfQ==',
    2: 'RkxBR3tqc19zZWNyZXRfZm91bmR9',
    3: 'RkxBR3tjc3NfaGlkZGVuX3ZhbHVlfQ==',
    4: 'RkxBR3tiYXNlNjRfZGVjb2RlZF9va30=',
    5: 'RkxBR3tzcWxfbG9naW5fYnlwYXNzfQ==',
    6: 'RkxBR3tjb29raWVfdGFtcGVyZWR9',
    7: 'RkxBR3tpZG9yX2xlYWt9',
    8: 'RkxBR3t4c3NfcmVmbGVjdGVkfQ==',
    9: 'RkxBR3tkb21feHNzfQ==',
    10: 'RkxBR3tqd3RfcGF5bG9hZF9yZWFkfQ==',
    11: 'RkxBR3toaWRkZW5faW5wdXR9',
    12: 'RkxBR3tyb2JvdHNfdHh0X2xlYWt9',
    13: 'RkxBR3tnaXRfZXhwb3NlZH0=',
    14: 'RkxBR3t1bmlvbl9zcWx9',
    15: 'RkxBR3tkZWJ1Z19wYXJhbX0=',
  };
  function flag(id) {
    return atob(FLAGS_B64[id]);
  }

  // ===== База задач =====
  const TASKS = [
    { id: 1, title: 'Пароль в комментарии HTML', hint: 'Открой главную страницу и нажми Ctrl+U (исходный код)' },
    { id: 2, title: 'Пароль в JS-файле', hint: 'Посмотри подключённые скрипты в DevTools → Sources' },
    { id: 3, title: 'Пароль в CSS', hint: 'Иногда секреты прячут в стилях' },
    { id: 4, title: 'Base64 в исходнике', hint: 'Строка выглядит как Base64 — декодируй её' },
    { id: 5, title: 'Обход входа через SQL-инъекцию', hint: "Попробуй ' OR 1=1-- в поле логина" },
    { id: 6, title: 'Подделка Cookie', hint: 'Измени Cookie admin=false на admin=true' },
    { id: 7, title: 'IDOR — чужие данные', hint: 'Измени ?id=1 на ?id=2' },
    { id: 8, title: 'Отражённый XSS', hint: 'Введи <script>alert(1)</script> в поиск' },
    { id: 9, title: 'DOM XSS', hint: 'Посмотри, как параметр вставляется в HTML' },
    { id: 10, title: 'JWT без подписи', hint: 'Декодируй среднюю часть токена (Base64)' },
    { id: 11, title: 'Скрытое поле формы', hint: 'В HTML главной страницы есть <input type="hidden"> с паролем' },
    { id: 12, title: 'Пароль в robots.txt', hint: 'Проверь /robots.txt' },
    { id: 13, title: 'Утечка через .git', hint: 'Проверь /.git/config' },
    { id: 14, title: 'SQL-инъекция UNION', hint: 'Используй UNION SELECT для вывода flag' },
    { id: 15, title: 'Обход через параметр отладки', hint: 'Добавь ?debug=1' },
  ];

  // ===== Базовый путь сайта (для GitHub Pages это /cyberpolygon/) =====
  const BASE = (() => {
    const marker = '/cyberpolygon/';
    const i = location.pathname.indexOf(marker);
    return i !== -1 ? location.pathname.slice(0, i + marker.length) : '/';
  })();

  // ===== Прогресс студента (localStorage браузера) =====
  const STORAGE_KEY = 'cyberpolygon_solved_v1';
  let solved = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(raw)) {
      raw.forEach((id) => {
        if (TASKS.some((t) => t.id === Number(id))) solved.add(Number(id));
      });
    }
  } catch (e) {}

  function saveSolved() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...solved]));
    } catch (e) {}
  }

  // ===== Вспомогательные функции =====
  const app = document.getElementById('app');
  let loginResult = null; // null | 'ok' | 'fail'
  let submitResult = null; // { ok, task }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function link(path, text, cls) {
    return `<a href="${BASE}${path}"${cls ? ` class="${cls}"` : ''}>${text}</a>`;
  }

  function jsonBlock(obj, pretty) {
    const text = pretty ? JSON.stringify(obj, null, 2) : JSON.stringify(obj);
    return `<pre class="code">${esc(text)}</pre>`;
  }

  function setPage(title, html) {
    document.title = title;
    app.innerHTML = html;
  }

  // Выполняет <script>, вставленные через innerHTML (нужно для отражённого XSS)
  function runScripts(container) {
    container.querySelectorAll('script').forEach((oldScript) => {
      const s = document.createElement('script');
      for (const attr of oldScript.attributes) s.setAttribute(attr.name, attr.value);
      s.textContent = oldScript.textContent;
      oldScript.replaceWith(s);
    });
  }

  // ===== Страницы =====
  function renderHome() {
    setPage('Учебный киберполигон', `
      <h1>Добро пожаловать на учебный киберполигон</h1>
      <p>Это намеренно уязвимый сайт для обучения. Все задачи — на странице ${link('tasks', '/tasks')}.</p>

      <form data-form="search" action="${BASE}search" method="get">
        <input name="q" placeholder="Поиск...">
        <button>Найти</button>
      </form>

      <input type="hidden" name="secret" value="${flag(11)}">

      <h2>Разделы полигона</h2>
      <nav>
        <ul>
          <li>${link('tasks', '📋 Список задач и отправка флагов')}</li>
          <li>${link('login', '🔐 Логин (SQLi)')}</li>
          <li>${link('admin', '🛠 Admin (Cookie)')}</li>
          <li>${link('user?id=1', '👤 IDOR')}</li>
          <li>${link('search?q=test', '🔎 Поиск (XSS)')}</li>
          <li>${link('dom?name=test', '🧩 DOM XSS')}</li>
          <li>${link('jwt', '🎫 JWT')}</li>
          <li>${link('products?id=1', '📦 Товары (SQL UNION)')}</li>
          <li>${link('debug', '🐞 Debug')}</li>
        </ul>
      </nav>
    `);
  }

  function renderTasks(query) {
    const reset = query.get('reset') === '1';
    const doneCount = TASKS.filter((t) => solved.has(t.id)).length;
    const percent = Math.round((doneCount / TASKS.length) * 100);

    const items = TASKS.map((t) => {
      const isDone = solved.has(t.id);
      return `<li class="card task${isDone ? ' done' : ''}">
  <div>
    <b>${t.id}. ${esc(t.title)}</b> ${isDone ? '<span class="flag">✅ решено</span>' : ''}<br>
    <span class="hint">${esc(t.hint)}</span>
  </div>
  ${
    isDone
      ? ''
      : `<form data-form="submit-flag" method="post" action="${BASE}submit">
    <input name="id" type="hidden" value="${t.id}">
    <input name="flag" placeholder="FLAG{...}" autocomplete="off" required>
    <button>Отправить</button>
  </form>`
  }
</li>`;
    }).join('');

    setPage('Задачи — Киберполигон', `
      <h1>Задачи (${TASKS.length})</h1>
      ${reset ? '<div class="card"><b>🔄 Прогресс сброшен.</b> Все задачи можно решать заново.</div>' : ''}
      <p>Решено: <b>${doneCount} / ${TASKS.length}</b></p>
      <div class="progress"><div style="width:${percent}%"></div></div>
      <form data-form="reset">
        <button type="submit" style="background:#8b2c2c">🔄 Сбросить мой прогресс</button>
      </form>
      <ul class="tasks">${items}</ul>
      ${link('', '← На главную', 'back')}
    `);
  }

  function renderSubmit() {
    const r = submitResult;
    if (!r) {
      setPage('Отправка флага — Киберполигон', `
        <div class="card"><h1>Отправка флага</h1><p>Сначала выбери задачу в списке.</p></div>
        ${link('tasks', '← К списку задач', 'back')}
      `);
      return;
    }

    if (r.ok) {
      const doneCount = TASKS.filter((t) => solved.has(t.id)).length;
      setPage('Верно! — Киберполигон', `
        <div class="card">
          <h1>✅ Верно!</h1>
          <p>Задача ${r.task.id}: ${esc(r.task.title)}</p>
          <p>Flag: <span class="flag">${esc(flag(r.task.id))}</span></p>
          <p>Решено: <b>${doneCount} / ${TASKS.length}</b></p>
        </div>
        ${link('tasks', '← К списку задач', 'back')}
      `);
    } else {
      setPage('Неверно — Киберполигон', `
        <div class="card">
          <h1>❌ Неверно</h1>
          <p>${r.task ? `Flag для задачи ${r.task.id} не подходит. Попробуй ещё раз.` : 'Задача не найдена.'}</p>
        </div>
        ${link('tasks', '← К списку задач', 'back')}
      `);
    }
  }

  function renderLogin() {
    if (loginResult === 'ok') {
      setPage('Вход выполнен — Киберполигон', `
        <div class="card">
          <h1>✅ Вход выполнен</h1>
          <p>Инъекция сработала! Flag: <span class="flag">${esc(flag(5))}</span></p>
        </div>
        ${link('login', '← Назад', 'back')}
      `);
      return;
    }
    if (loginResult === 'fail') {
      setPage('Ошибка входа — Киберполигон', `
        <div class="card">
          <h1>❌ Неверный логин или пароль</h1>
        </div>
        ${link('login', '← Попробовать снова', 'back')}
      `);
      return;
    }
    setPage('Вход — Киберполигон', `
      <h1>Вход</h1>
      <div class="card">
        <form data-form="login" method="post" action="${BASE}login">
          <p><input name="user" placeholder="Логин" autocomplete="off"></p>
          <p><input name="pass" type="text" placeholder="Пароль" autocomplete="off"></p>
          <button>Войти</button>
        </form>
      </div>
      ${link('', '← На главную', 'back')}
    `);
  }

  function renderAdmin() {
    const cookie = document.cookie || '';
    const isAdmin = /(?:^|;\s*)admin=true(?:\s*;|$)/.test(cookie);
    if (isAdmin) {
      setPage('Admin — Киберполигон', `
        ${jsonBlock({ ok: true, flag: flag(6) }, true)}
        ${link('', '← На главную', 'back')}
      `);
      return;
    }
    document.cookie = 'admin=false; path=/';
    setPage('Admin — Киберполигон', `
      ${jsonBlock({ ok: false, message: 'Доступ запрещён. Установлена cookie admin=false' }, true)}
      ${link('', '← На главную', 'back')}
    `);
  }

  function renderUser(query) {
    const id = String(query.get('id') || '1');
    const data = id === '2' ? { user: 'admin', flag: flag(7) } : { user: 'guest', id };
    setPage('Пользователь — Киберполигон', `
      ${jsonBlock(data)}
      ${link('user?id=1', '?id=1', 'back')}
      &nbsp; ${link('user?id=2', '?id=2')}
      <br>${link('', '← На главную', 'back')}
    `);
  }

  function renderSearch(query) {
    const q = query.get('q') || '';
    setPage('Поиск — Киберполигон', `
      <h2>Результаты поиска: ${q}</h2>
      <p>${/<script/i.test(q) ? esc(flag(8)) : 'Ничего не найдено'}</p>
      ${link('', '← На главную', 'back')}
    `);
    // скрипты из HTML через innerHTML сами не выполняются — запускаем вручную
    runScripts(app);
  }

  function renderDom(query) {
    const name = query.get('name') || '';
    setPage('DOM XSS — Киберполигон', `
      <h2>DOM XSS</h2>
      <div id="out"></div>
      ${link('', '← На главную', 'back')}
    `);
    const out = document.getElementById('out');
    if (out) {
      out.innerHTML = name;
      if (/<img/i.test(name)) console.log(flag(9));
    }
  }

  function base64url(str) {
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function renderJwt() {
    const token = `eyJhbGciOiJub25lIn0.${base64url(flag(10))}.`;
    setPage('JWT — Киберполигон', `
      ${jsonBlock({ token })}
      ${link('', '← На главную', 'back')}
    `);
  }

  function renderProducts(query) {
    const id = String(query.get('id') || '1');
    const data = /union[\s\S]+select/i.test(id)
      ? { rows: [{ name: flag(14) }] }
      : { rows: [{ name: 'Товар ' + id }] };
    setPage('Товары — Киберполигон', `
      ${jsonBlock(data)}
      ${link('products?id=1', '← Товар 1', 'back')}
    `);
  }

  function renderDebug(query) {
    const data = query.get('debug') === '1'
      ? { flag: flag(15) }
      : { message: 'Нет отладочной информации' };
    setPage('Debug — Киберполигон', `
      ${jsonBlock(data)}
      ${link('', '← На главную', 'back')}
    `);
  }

  function renderGitConfig() {
    setPage('.git/config — Киберполигон', `
      <pre class="code">[core]
  repositoryformatversion = 0
  # ${esc(flag(13))}</pre>
      ${link('', '← На главную', 'back')}
    `);
  }

  function renderRobots() {
    setPage('robots.txt — Киберполигон', `
      <pre class="code">User-agent: *
Disallow: /secret-admin
# ${esc(flag(12))}</pre>
      ${link('', '← На главную', 'back')}
    `);
  }

  function renderNotFound() {
    setPage('404 — Киберполигон', `
      <div class="card"><h1>404</h1><p>Страница не найдена.</p></div>
      ${link('', '← На главную', 'back')}
    `);
  }

  // ===== Роутер =====
  function currentRoute() {
    const u = new URL(location.href);
    let rel = u.pathname;
    if (rel.startsWith(BASE)) rel = rel.slice(BASE.length);
    else rel = rel.replace(/^\/+/, '');
    try {
      rel = decodeURIComponent(rel);
    } catch (e) {}
    rel = rel.replace(/\/+$/, '');
    return { path: rel, query: u.searchParams };
  }

  function render() {
    const { path, query } = currentRoute();
    switch (path) {
      case '':
      case 'index.html':
        renderHome();
        break;
      case 'tasks':
        renderTasks(query);
        break;
      case 'submit':
        renderSubmit();
        break;
      case 'login':
        renderLogin();
        break;
      case 'admin':
        renderAdmin();
        break;
      case 'user':
        renderUser(query);
        break;
      case 'search':
        renderSearch(query);
        break;
      case 'dom':
        renderDom(query);
        break;
      case 'jwt':
        renderJwt();
        break;
      case 'products':
        renderProducts(query);
        break;
      case 'debug':
        renderDebug(query);
        break;
      case '.git/config':
        renderGitConfig();
        break;
      case 'robots.txt':
        renderRobots();
        break;
      default:
        renderNotFound();
    }
  }

  function navigate(target, options) {
    const replace = options && options.replace;
    loginResult = null;
    const url = BASE + target;
    if (replace) history.replaceState(null, '', url);
    else history.pushState(null, '', url);
    render();
    window.scrollTo(0, 0);
  }

  // ===== Обработчики =====
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || a.target === '_blank' || /^(https?:|mailto:|#)/i.test(href)) return;
    e.preventDefault();
    const target = href.startsWith(BASE) ? href.slice(BASE.length) : href.replace(/^\/+/, '');
    navigate(target);
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest && e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const kind = form.dataset.form;

    if (kind === 'search') {
      navigate('search?q=' + encodeURIComponent(String(data.q || '')));
    } else if (kind === 'login') {
      const login = String(data.user || '');
      loginResult = /'?\s*or\s+1\s*=\s*1/i.test(login) ? 'ok' : 'fail';
      render();
    } else if (kind === 'submit-flag') {
      const id = Number(data.id);
      const task = TASKS.find((t) => t.id === id);
      const answer = String(data.flag || '').trim();
      if (task && flag(task.id) === answer) {
        solved.add(task.id);
        saveSolved();
        submitResult = { ok: true, task };
      } else {
        submitResult = { ok: false, task };
      }
      navigate('submit');
    } else if (kind === 'reset') {
      if (!window.confirm('Сбросить весь ваш прогресс по задачам?')) return;
      solved = new Set();
      saveSolved();
      navigate('tasks?reset=1');
    }
  });

  window.addEventListener('popstate', () => {
    loginResult = null;
    render();
  });

  // ===== Старт: обработать редирект из 404.html (?__spa=...) =====
  const initialParams = new URLSearchParams(location.search);
  if (initialParams.has('__spa')) {
    let target = initialParams.get('__spa') || '';
    if (target.startsWith('/')) target = target.slice(1);
    history.replaceState(null, '', BASE + target);
  }
  render();
})();
