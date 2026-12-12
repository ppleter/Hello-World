const form = document.getElementById('note-form');
const titleInput = document.getElementById('note-title');
const contentInput = document.getElementById('note-content');
const notesSection = document.getElementById('notes');
const status = document.getElementById('status');

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error((await res.json()).error || 'Er ging iets mis');
  return res.json();
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('nl-NL');
}

async function loadNotes() {
  status.textContent = 'Laden...';
  try {
    const notes = await api('/api/notes');
    renderNotes(notes);
    status.textContent = notes.length ? '' : 'Nog geen notities.';
  } catch (err) {
    status.textContent = err.message;
  }
}

function renderNotes(notes) {
  notesSection.innerHTML = '';
  for (const note of notes) {
    const el = document.createElement('article');
    el.className = 'note';

    const h2 = document.createElement('h2');
    h2.textContent = note.title;
    const p = document.createElement('p');
    p.textContent = note.content;
    const time = document.createElement('time');
    time.textContent = `Aangepast: ${formatDate(note.updatedAt)}`;

    const actions = document.createElement('div');
    actions.className = 'actions';

    const editBtn = document.createElement('button');
    editBtn.textContent = 'Bewerken';
    editBtn.onclick = () => startEdit(note, el);

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Verwijderen';
    deleteBtn.className = 'delete';
    deleteBtn.onclick = async () => {
      try {
        await api(`/api/notes/${note.id}`, { method: 'DELETE' });
        loadNotes();
      } catch (err) {
        status.textContent = err.message;
      }
    };

    actions.append(editBtn, deleteBtn);
    el.append(h2, p, time, actions);
    notesSection.appendChild(el);
  }
}

function startEdit(note, el) {
  el.innerHTML = '';
  const title = document.createElement('input');
  title.value = note.title;
  const content = document.createElement('textarea');
  content.rows = 4;
  content.value = note.content;
  const saveBtn = document.createElement('button');
  saveBtn.textContent = 'Opslaan';
  saveBtn.onclick = async () => {
    try {
      await api(`/api/notes/${note.id}`, {
        method: 'PUT',
        body: JSON.stringify({ title: title.value, content: content.value }),
      });
      loadNotes();
    } catch (err) {
      status.textContent = err.message;
    }
  };
  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = 'Annuleren';
  cancelBtn.onclick = loadNotes;
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(saveBtn, cancelBtn);
  el.append(title, content, actions);
}

form.onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api('/api/notes', {
      method: 'POST',
      body: JSON.stringify({ title: titleInput.value, content: contentInput.value }),
    });
    titleInput.value = '';
    contentInput.value = '';
    loadNotes();
  } catch (err) {
    status.textContent = err.message;
  }
};

loadNotes();
