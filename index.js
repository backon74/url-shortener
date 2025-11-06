require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');   // HINT: body parsing middleware
const dns = require('dns');                   // HINT: dns.lookup for host check
const { URL } = require('url');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use('/public', express.static(`${process.cwd()}/public`));
app.use(bodyParser.urlencoded({ extended: false })); // parse form posts

app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

// optional sanity endpoint
app.get('/api/hello', (req, res) => {
  res.json({ greeting: 'hello API' });
});

/* ===== URL Shortener logic ===== */

// simple in-memory store
let nextId = 1;
const urlById = new Map(); // id -> original
const idByUrl = new Map(); // original -> id

// POST: create short URL
app.post('/api/shorturl', (req, res) => {
  const input = req.body.url;

  // validate URL syntax with URL()
  let parsed;
  try {
    parsed = new URL(input);
  } catch (e) {
    return res.json({ error: 'invalid url' });
  }
  // only http/https allowed
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return res.json({ error: 'invalid url' });
  }

  // validate hostname via DNS
  dns.lookup(parsed.hostname, (err) => {
    if (err) return res.json({ error: 'invalid url' });

    // reuse existing id if already shortened
    if (idByUrl.has(input)) {
      const existing = idByUrl.get(input);
      return res.json({ original_url: input, short_url: existing });
    }

    const id = nextId++;
    idByUrl.set(input, id);
    urlById.set(id, input);
    res.json({ original_url: input, short_url: id });
  });
});

// GET: redirect by short URL
app.get('/api/shorturl/:id', (req, res) => {
  const id = Number(req.params.id);
  const original = urlById.get(id);
  if (!original) {
    return res.status(404).json({ error: 'No short URL found for given input' });
  }
  res.redirect(original);
});

app.listen(port, () => console.log(`Listening on port ${port}`));