const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const NOTES_FILE = path.join(DATA_DIR, 'notes.json');

function loadNotes() {
  try {
    return JSON.parse(fs.readFileSync(NOTES_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveNotes(notes) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2));
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('Ongeldige JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  const filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Verboden');
  }
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Niet gevonden');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (pathname.startsWith('/api/notes')) {
    try {
      const notes = loadNotes();
      const id = pathname.split('/')[3];

      if (req.method === 'GET' && !id) return sendJson(res, 200, notes);

      if (req.method === 'POST' && !id) {
        const body = await readBody(req);
        const now = new Date().toISOString();
        const note = {
          id: crypto.randomUUID(),
          title: String(body.title || ''),
          content: String(body.content || ''),
          createdAt: now,
          updatedAt: now,
        };
        notes.unshift(note);
        saveNotes(notes);
        return sendJson(res, 201, note);
      }

      if (id && req.method === 'PUT') {
        const body = await readBody(req);
        const index = notes.findIndex((n) => n.id === id);
        if (index === -1) return sendJson(res, 404, { error: 'Notitie niet gevonden' });
        notes[index] = {
          ...notes[index],
          title: body.title !== undefined ? String(body.title) : notes[index].title,
          content: body.content !== undefined ? String(body.content) : notes[index].content,
          updatedAt: new Date().toISOString(),
        };
        saveNotes(notes);
        return sendJson(res, 200, notes[index]);
      }

      if (id && req.method === 'DELETE') {
        const index = notes.findIndex((n) => n.id === id);
        if (index === -1) return sendJson(res, 404, { error: 'Notitie niet gevonden' });
        const [removed] = notes.splice(index, 1);
        saveNotes(notes);
        return sendJson(res, 200, removed);
      }

      return sendJson(res, 405, { error: 'Methode niet toegestaan' });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === 'GET') return serveStatic(req, res, pathname);
  sendJson(res, 405, { error: 'Methode niet toegestaan' });
});

server.listen(PORT, () => {
  console.log(`Notitie-app draait op http://localhost:${PORT}`);
});
