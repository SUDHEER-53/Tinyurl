const path = require('path');
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Static files (Dashboard + basic frontend)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Routes
const healthRouter = require('./routes/health');
const linksRouter = require('./routes/links');

app.use('/', healthRouter);          // /healthz
app.use('/api', linksRouter);        // /api/links, /api/links/:code

// Stats page: /code/:code  (serves public/stats.html)
app.get('/code/:code', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'stats.html'));
});

// Redirect route: /:code (302 or 404)
const db = require('./db');
app.get('/:code', async (req, res, next) => {
  // Ignore if path starts with known prefixes
  const first = req.params.code;
  if (first === 'api' || first === 'healthz' || first === 'code') {
    return next();
  }

  try {
    const { code } = req.params;

    const result = await db.query(
      `UPDATE short_links
       SET total_clicks = total_clicks + 1,
           last_clicked_at = NOW()
       WHERE code = $1
       RETURNING target_url`,
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('Not found');
    }

    const url = result.rows[0].target_url;
    return res.redirect(302, url);
  } catch (err) {
    console.error('Redirect error:', err);
    res.status(500).send('Internal server error');
  }
});

// Root (/) is served by static public/index.html automatically

app.listen(PORT, () => {
  console.log(`TinyLink server listening on port ${PORT}`);
});
