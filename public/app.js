const $ = (id) => document.getElementById(id);

let token = localStorage.getItem('token');
let jobs = [];

function setMsg(el, text, ok) {
  el.textContent = text || '';
  el.style.color = ok ? '#16a34a' : '#dc2626';
}

async function api(path, method, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch('/api' + path, {
    method: method || 'GET',
    headers: headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    logout();
    throw new Error('Session expired. Please login again.');
  }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function nameFromToken(t) {
  try {
    const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(p)))).name || '';
  } catch (e) {
    return '';
  }
}

function showAuth() {
  $('auth').classList.remove('hidden');
  $('app').classList.add('hidden');
}

function showApp() {
  $('auth').classList.add('hidden');
  $('app').classList.remove('hidden');
  $('welcome').textContent = 'Hi, ' + nameFromToken(token);
  loadJobs();
}

function logout() {
  token = null;
  localStorage.removeItem('token');
  jobs = [];
  showAuth();
}

$('tab-login').onclick = () => {
  $('tab-login').classList.add('active');
  $('tab-register').classList.remove('active');
  $('login-form').classList.remove('hidden');
  $('register-form').classList.add('hidden');
  setMsg($('auth-msg'), '');
};

$('tab-register').onclick = () => {
  $('tab-register').classList.add('active');
  $('tab-login').classList.remove('active');
  $('register-form').classList.remove('hidden');
  $('login-form').classList.add('hidden');
  setMsg($('auth-msg'), '');
};

$('login-form').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const data = await api('/login', 'POST', {
      email: $('login-email').value,
      password: $('login-password').value
    });
    token = data.token;
    localStorage.setItem('token', token);
    $('login-password').value = '';
    setMsg($('auth-msg'), '');
    showApp();
  } catch (err) {
    setMsg($('auth-msg'), err.message);
  }
};

$('register-form').onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api('/register', 'POST', {
      name: $('reg-name').value,
      email: $('reg-email').value,
      password: $('reg-password').value
    });
    $('register-form').reset();
    $('tab-login').click();
    setMsg($('auth-msg'), 'Registered! Please login.', true);
  } catch (err) {
    setMsg($('auth-msg'), err.message);
  }
};

$('logout').onclick = logout;

async function loadJobs() {
  try {
    jobs = await api('/jobs');
    render();
  } catch (err) {
    setMsg($('app-msg'), err.message);
  }
}

function render() {
  const statuses = ['Applied', 'Interview', 'Offer', 'Rejected'];

  const stats = $('stats');
  stats.innerHTML = '';
  statuses.forEach((s) => {
    const box = document.createElement('div');
    box.className = 'stat';
    const num = document.createElement('b');
    num.textContent = jobs.filter((j) => j.status === s).length;
    box.appendChild(num);
    box.appendChild(document.createTextNode(s));
    stats.appendChild(box);
  });

  const filter = $('filter').value;
  const list = $('jobs');
  list.innerHTML = '';

  const shown = jobs.filter((j) => filter === 'All' || j.status === filter);
  if (shown.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'No jobs yet. Add your first one above.';
    list.appendChild(empty);
    return;
  }

  shown.forEach((j) => {
    const card = document.createElement('div');
    card.className = 'job';

    const badge = document.createElement('span');
    badge.className = 'badge ' + j.status;
    badge.textContent = j.status;
    card.appendChild(badge);

    const title = document.createElement('h3');
    title.textContent = j.company + ' - ' + j.role;
    card.appendChild(title);

    if (j.applied_date) {
      const d = document.createElement('p');
      d.textContent = 'Applied: ' + j.applied_date.slice(0, 10);
      card.appendChild(d);
    }
    if (j.notes) {
      const n = document.createElement('p');
      n.textContent = j.notes;
      card.appendChild(n);
    }

    const actions = document.createElement('div');
    actions.className = 'actions';

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'secondary';
    edit.textContent = 'Edit';
    edit.onclick = () => startEdit(j);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'danger';
    del.textContent = 'Delete';
    del.onclick = () => removeJob(j.id);

    actions.appendChild(edit);
    actions.appendChild(del);
    card.appendChild(actions);
    list.appendChild(card);
  });
}

function startEdit(j) {
  $('job-id').value = j.id;
  $('company').value = j.company;
  $('role').value = j.role;
  $('status').value = j.status;
  $('applied_date').value = j.applied_date ? j.applied_date.slice(0, 10) : '';
  $('notes').value = j.notes || '';
  $('save-btn').textContent = 'Update Job';
  $('cancel-btn').classList.remove('hidden');
  window.scrollTo(0, 0);
}

function resetForm() {
  $('job-form').reset();
  $('job-id').value = '';
  $('save-btn').textContent = 'Add Job';
  $('cancel-btn').classList.add('hidden');
}

$('cancel-btn').onclick = resetForm;

$('job-form').onsubmit = async (e) => {
  e.preventDefault();
  const body = {
    company: $('company').value,
    role: $('role').value,
    status: $('status').value,
    applied_date: $('applied_date').value,
    notes: $('notes').value
  };
  try {
    const id = $('job-id').value;
    if (id) {
      await api('/jobs/' + id, 'PUT', body);
    } else {
      await api('/jobs', 'POST', body);
    }
    resetForm();
    setMsg($('app-msg'), '');
    loadJobs();
  } catch (err) {
    setMsg($('app-msg'), err.message);
  }
};

async function removeJob(id) {
  if (!confirm('Delete this job?')) return;
  try {
    await api('/jobs/' + id, 'DELETE');
    loadJobs();
  } catch (err) {
    setMsg($('app-msg'), err.message);
  }
}

$('filter').onchange = render;

if (token) {
  showApp();
} else {
  showAuth();
                                                    }
