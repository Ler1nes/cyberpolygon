const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ===== База задач =====
const TASKS = [
  { id: 1, title: 'Пароль в комментарии HTML', hint: 'Открой исходный код страницы (Ctrl+U)', flag: 'FLAG{html_comment_master}' },
  { id: 2, title: 'Пароль в JS-файле', hint: 'Посмотри подключённые скрипты в DevTools → Sources', flag: 'FLAG{js_secret_found}' },
  { id: 3, title: 'Пароль в CSS', hint: 'Иногда секреты прячут в стилях', flag: 'FLAG{css_hidden_value}' },
  { id: 4, title: 'Base64 в исходнике', hint: 'Строка выглядит как Base64 — декодируй её', flag: 'FLAG{base64_decoded_ok}' },
  { id: 5, title: 'Обход входа через SQL-инъекцию', hint: "Попробуй ' OR 1=1-- в поле логина", flag: 'FLAG{sql_login_bypass}' },
  { id: 6, title: 'Подделка Cookie', hint: 'Измени Cookie admin=false на admin=true', flag: 'FLAG{cookie_tampered}' },
  { id: 7, title: 'IDOR — чужие данные', hint: 'Измени ?id=1 на ?id=2', flag: 'FLAG{idor_leak}' },
  { id: 8, title: 'Отражённый XSS', hint: 'Введи <script>alert(1)</script> в поиск', flag: 'FLAG{xss_reflected}' },
  { id: 9, title: 'DOM XSS', hint: 'Посмотри, как параметр вставляется в HTML', flag: 'FLAG{dom_xss}' },
  { id: 10, title: 'JWT без подписи', hint: 'Декодируй среднюю часть токена (Base64)', flag: 'FLAG{jwt_payload_read}' },
  { id: 11, title: 'Скрытое поле формы', hint: 'В HTML есть <input type="hidden"> с паролем', flag: 'FLAG{hidden_input}' },
  { id: 12, title: 'Пароль в robots.txt', hint: 'Проверь /robots.txt', flag: 'FLAG{robots_txt_leak}' },
  { id: 13, title: 'Утечка через .git', hint: 'Проверь /.git/config', flag: 'FLAG{git_exposed}' },
  { id: 14, title: 'SQL-инъекция UNION', hint: 'Используй UNION SELECT для вывода flag', flag: 'FLAG{union_sql}' },
  { id: 15, title: 'Обход через параметр отладки', hint: 'Добавь ?debug=1', flag: 'FLAG{debug_param}' },
];

// ===== Прогресс каждого студента =====
// Ключ — случайный идентификатор в cookie браузера.
// У каждого студента (со своего устройства/браузера) свой прогресс.
const progress = new Map(); // sid -> Set(taskId)

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i === -1) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}

function getSid(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  let sid = cookies.polygon_sid;
  if (!sid || !/^[a-f0-9]{32}$/.test(sid)) {
    sid = crypto.randomBytes(16).toString('hex');
    res.append('Set-Cookie', `polygon_sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  }
  if (!progress.has(sid)) progress.set(sid, new Set());
  return sid;
}

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="/style.css">
</head>
<body><main>${body}</main></body>
</html>`;
}

// ===== Главная страница (HTML с секретами) =====
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ===== Статика: JS и CSS с секретами =====
app.get('/app.js', (req, res) => {
  res.type('application/javascript').send(`
// FLAG{js_secret_found}
const API_KEY = "FLAG{js_secret_found}";
// Строка ниже закодирована в Base64. Сможешь декодировать?
const encoded = "RkxBR3tiYXNlNjRfZGVjb2RlZF9va30=";
console.log("debug mode");
`);
});

app.get('/style.css', (req, res) => {
  res.type('text/css').send(`
/* FLAG{css_hidden_value} */
:root { color-scheme: dark; }
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  background: #111;
  color: #eee;
  line-height: 1.5;
}
main { max-width: 880px; margin: 0 auto; padding: 24px 16px 64px; }
h1 { margin-top: 0; font-size: 1.8rem; }
h2 { margin-top: 1.6rem; }
a { color: #7cc4ff; }
nav ul { list-style: none; padding: 0; display: grid; gap: 8px; }
nav li a { display: block; padding: 10px 14px; background: #1c1f26; border: 1px solid #2c3240; border-radius: 10px; text-decoration: none; color: #e6edf3; }
nav li a:hover { border-color: #7cc4ff; }
form { margin: 12px 0; }
input, button { font: inherit; }
input[type="text"], input[name="q"], input[name="user"], input[name="pass"], input[name="flag"], input[name="name"] {
  padding: 8px 10px; border-radius: 8px; border: 1px solid #39404f; background: #171a21; color: #eee;
}
button { padding: 8px 14px; border-radius: 8px; border: 0; background: #2f81f7; color: #fff; cursor: pointer; }
button:hover { background: #4b95ff; }
.card { background: #1c1f26; border: 1px solid #2c3240; border-radius: 12px; padding: 16px; margin: 12px 0; }
.hint { color: #9aa7b8; }
.flag { color: #58d68d; font-weight: 700; }
.error { color: #ff7b72; font-weight: 600; }
.task { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; justify-content: space-between; }
.task form { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; }
.task.done { border-color: #2e7d4f; }
.progress { height: 10px; background: #1c1f26; border-radius: 999px; overflow: hidden; border: 1px solid #2c3240; }
.progress > div { height: 100%; background: #2f81f7; }
ul.tasks { list-style: none; padding: 0; display: grid; gap: 10px; }
.back { display: inline-block; margin-top: 16px; }
code { background: #171a21; padding: 2px 6px; border-radius: 6px; }
`);
});

// ===== robots.txt и .git =====
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *
Disallow: /secret-admin
# FLAG{robots_txt_leak}
`);
});

app.get('/.git/config', (req, res) => {
  res.type('text/plain').send(`[core]
  repositoryformatversion = 0
  # FLAG{git_exposed}
`);
});

// ===== Задачи =====
app.get('/tasks', (req, res) => {
  const sid = getSid(req, res);
  const done = progress.get(sid);
  const doneCount = TASKS.filter((t) => done.has(t.id)).length;
  const percent = Math.round((doneCount / TASKS.length) * 100);

  const items = TASKS.map((t) => {
    const isDone = done.has(t.id);
    return `<li class="card task${isDone ? ' done' : ''}">
  <div>
    <b>${t.id}. ${t.title}</b> ${isDone ? '<span class="flag">✅ решено</span>' : ''}<br>
    <span class="hint">${t.hint}</span>
  </div>
  ${
    isDone
      ? ''
      : `<form method="post" action="/submit">
    <input name="id" type="hidden" value="${t.id}">
    <input name="flag" placeholder="FLAG{...}" autocomplete="off" required>
    <button>Отправить</button>
  </form>`
  }
</li>`;
  }).join('');

  res.send(
    page(
      'Задачи — Киберполигон',
      `<h1>Задачи (${TASKS.length})</h1>
${req.query.reset === '1' ? '<div class="card"><b>🔄 Прогресс сброшен.</b> Все задачи можно решать заново.</div>' : ''}
<p>Решено: <b>${doneCount} / ${TASKS.length}</b></p>
<div class="progress"><div style="width:${percent}%"></div></div>
<form method="post" action="/reset" onsubmit="return confirm('Сбросить весь ваш прогресс по задачам?');">
  <button type="submit" style="background:#8b2c2c">🔄 Сбросить мой прогресс</button>
</form>
<ul class="tasks">${items}</ul>
<a class="back" href="/">← На главную</a>`
    )
  );
});

// ===== Сброс прогресса текущего студента =====
app.post('/reset', (req, res) => {
  const sid = getSid(req, res);
  progress.set(sid, new Set());
  res.redirect(303, '/tasks?reset=1');
});

// ===== Сброс прогресса всех студентов (для преподавателя, по ключу TEACHER_KEY) =====
app.all('/teacher/reset-all', (req, res) => {
  const expected = process.env.TEACHER_KEY;
  const provided = String(req.query.key || (req.body && req.body.key) || '');
  if (!expected || provided !== expected) {
    return res.status(403).json({ ok: false, message: 'Доступ запрещён: нужен верный ключ TEACHER_KEY' });
  }
  progress.clear();
  res.json({ ok: true, message: 'Прогресс всех студентов сброшен' });
});

// ===== Отправка flag =====
app.post('/submit', (req, res) => {
  const sid = getSid(req, res);
  const done = progress.get(sid);
  const { id, flag } = req.body || {};
  const task = TASKS.find((t) => t.id == id);
  const answer = String(flag || '').trim();

  if (task && task.flag === answer) {
    done.add(task.id);
    const doneCount = TASKS.filter((t) => done.has(t.id)).length;
    return res.send(
      page(
        'Верно! — Киберполигон',
        `<div class="card">
  <h1>✅ Верно!</h1>
  <p>Задача ${task.id}: ${task.title}</p>
  <p>Flag: <span class="flag">${task.flag}</span></p>
  <p>Решено: <b>${doneCount} / ${TASKS.length}</b></p>
</div>
<a class="back" href="/tasks">← К списку задач</a>`
      )
    );
  }

  res.send(
    page(
      'Неверно — Киберполигон',
      `<div class="card">
  <h1>❌ Неверно</h1>
  <p>${task ? `Flag для задачи ${task.id} не подходит. Попробуй ещё раз.` : 'Задача не найдена.'}</p>
</div>
<a class="back" href="/tasks">← К списку задач</a>`
    )
  );
});

// ===== Логин с SQL-инъекцией =====
app.get('/login', (req, res) => {
  res.send(
    page(
      'Вход — Киберполигон',
      `<h1>Вход</h1>
<div class="card">
  <form method="post" action="/login">
    <p><input name="user" placeholder="Логин" autocomplete="off"></p>
    <p><input name="pass" type="text" placeholder="Пароль" autocomplete="off"></p>
    <button>Войти</button>
  </form>
</div>
<a class="back" href="/">← На главную</a>`
    )
  );
});

app.post('/login', (req, res) => {
  const { user, pass } = req.body || {};
  const login = String(user || '');
  // Намеренно уязвимая "SQL-инъекция"
  if (/'?\s*or\s+1\s*=\s*1/i.test(login)) {
    return res.send(
      page(
        'Вход выполнен — Киберполигон',
        `<div class="card">
  <h1>✅ Вход выполнен</h1>
  <p>Инъекция сработала! Flag: <span class="flag">FLAG{sql_login_bypass}</span></p>
</div>
<a class="back" href="/login">← Назад</a>`
      )
    );
  }
  res.send(
    page(
      'Ошибка входа — Киберполигон',
      `<div class="card">
  <h1>❌ Неверный логин или пароль</h1>
</div>
<a class="back" href="/login">← Попробовать снова</a>`
    )
  );
});

// ===== Cookie-задача =====
app.get('/admin', (req, res) => {
  const cookie = req.headers.cookie || '';
  if (/(?:^|;\s*)admin=true(?:\s*;|$)/.test(cookie)) {
    return res.json({ ok: true, flag: 'FLAG{cookie_tampered}' });
  }
  res.setHeader('Set-Cookie', 'admin=false; Path=/');
  res.json({ ok: false, message: 'Доступ запрещён. Установлена cookie admin=false' });
});

// ===== IDOR =====
app.get('/user', (req, res) => {
  const id = String(req.query.id ?? '1');
  if (id === '2') return res.json({ user: 'admin', flag: 'FLAG{idor_leak}' });
  res.json({ user: 'guest', id });
});

// ===== XSS reflected =====
app.get('/search', (req, res) => {
  const q = String(req.query.q || '');
  res.send(
    page(
      'Поиск — Киберполигон',
      `<h2>Результаты поиска: ${q}</h2>
<p>${/<script/i.test(q) ? 'FLAG{xss_reflected}' : 'Ничего не найдено'}</p>
<a class="back" href="/">← На главную</a>`
    )
  );
});

// ===== DOM XSS =====
app.get('/dom', (req, res) => {
  res.send(
    page(
      'DOM XSS — Киберполигон',
      `<h2>DOM XSS</h2>
<div id="out"></div>
<a class="back" href="/">← На главную</a>
<script>
  const p = new URLSearchParams(location.search).get('name') || '';
  document.getElementById('out').innerHTML = p;
  if (/<img/i.test(p)) console.log('FLAG{dom_xss}');
</script>`
    )
  );
});

// ===== JWT =====
app.get('/jwt', (req, res) => {
  // header.payload.signature, payload = base64url("FLAG{jwt_payload_read}")
  const payload = Buffer.from('FLAG{jwt_payload_read}').toString('base64url');
  res.json({ token: `eyJhbGciOiJub25lIn0.${payload}.` });
});

// ===== SQL UNION =====
app.get('/products', (req, res) => {
  const id = String(req.query.id ?? '1');
  if (/union[\s\S]+select/i.test(id)) {
    return res.json({ rows: [{ name: 'FLAG{union_sql}' }] });
  }
  res.json({ rows: [{ name: 'Товар ' + id }] });
});

// ===== Debug param =====
app.get('/debug', (req, res) => {
  if (req.query.debug === '1') return res.json({ flag: 'FLAG{debug_param}' });
  res.json({ message: 'Нет отладочной информации' });
});

// ===== Healthcheck для Railway =====
app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Полигон запущен: http://localhost:${PORT}`);
});
