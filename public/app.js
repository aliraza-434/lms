const apiBase = '/api';

const userInfoEl = document.getElementById('user-info');

async function getMe(){
  const token = localStorage.getItem('token');
  if(!token) return null;
  try{
    const res = await fetch(`${apiBase}/me`, { headers: { Authorization: `Bearer ${token}` }});
    if(!res.ok) { localStorage.removeItem('token'); return null }
    return await res.json();
  }catch(e){ localStorage.removeItem('token'); return null }
}

function updateUserUI(user){
  if(!user){
    userInfoEl.textContent = '';
    return;
  }
  userInfoEl.innerHTML = `${escapeHtml(user.name)} (${escapeHtml(user.role)}) <button id="logout-btn" class="btn btn-ghost">Logout</button>`;
  document.getElementById('logout-btn').addEventListener('click', ()=>{ localStorage.removeItem('token'); window.location.reload(); });
}

document.getElementById('btn-show-login').addEventListener('click', ()=>{ show('login'); });
document.getElementById('btn-show-register').addEventListener('click', ()=>{ show('register'); });

function show(which){
  document.getElementById('login-form').classList.toggle('hidden', which!=='login');
  document.getElementById('register-form').classList.toggle('hidden', which!=='register');
}

// register
document.getElementById('reg-submit').addEventListener('click', async ()=>{
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;
  const res = await fetch(`${apiBase}/auth/register`, {
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({name,email,password,role})
  });
  const data = await res.json();
  document.getElementById('reg-msg').textContent = data.error ? `Error: ${data.error}` : 'Registered! You are logged in.';
  if(data.token) localStorage.setItem('token', data.token);
  const me = await getMe(); updateUserUI(me);
  loadCourses();
});

// login
document.getElementById('login-submit').addEventListener('click', async ()=>{
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const res = await fetch(`${apiBase}/auth/login`, {
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email,password})
  });
  const data = await res.json();
  document.getElementById('login-msg').textContent = data.error ? `Error: ${data.error}` : 'Logged in';
  if(data.token) localStorage.setItem('token', data.token);
  const me = await getMe(); updateUserUI(me);
  loadCourses();
});

async function loadCourses(){
  const res = await fetch(`${apiBase}/courses`);
  const courses = await res.json();
  const el = document.getElementById('courses-list');
  el.innerHTML = '';
  (courses||[]).forEach(c=>{
    const card = document.createElement('div');
    card.className = 'course-card';
    card.innerHTML = `<h4>${escapeHtml(c.title)}</h4><div class="course-meta">${escapeHtml(c.description||'No description')}</div>`;
    el.appendChild(card);
  });
}

function escapeHtml(s){ if(!s) return ''; return s.replace(/[&<>"']/g, (m)=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m])) }

// initial
(async ()=>{ const me = await getMe(); updateUserUI(me); loadCourses(); })();
