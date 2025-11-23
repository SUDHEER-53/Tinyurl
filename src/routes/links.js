const express = require('express');
const router = express.Router();
const db = require('../db');
const { generateShortCode } = require('../utils/shortcode ');

const CODE_REGEX = /^[A-Za-z0-9]{6,8}$/;


function isValidUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    return !!u.protocol && !!u.host;
  } catch {
    return false;
  }
}

/**
 * POST /api/links
 * Body: { url: string, code?: string }
 */
router.post('/links', async (req, res) => {
  try {
    const { url, code: rawCode } = req.body || {};

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'url is required' });
    }

    if (!isValidUrl(url)) {
      return res.status(400).json({ error: 'Invalid URL' });
    }

    let code = rawCode;

    if (code != null && code !== '') {
      if (!CODE_REGEX.test(code)) {
        return res.status(400).json({ error: 'code must match [A-Za-z0-9]{6,8}' });
      }
    } else {
      // auto-generate
      code = generateShortCode();
    }

    // Check uniqueness
    const existing = await db.query('SELECT id FROM short_links WHERE code = $1', [code]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Code already exists', code });
    }

    const insert = await db.query(
      `INSERT INTO short_links (code, target_url)
       VALUES ($1, $2)
       RETURNING id, code, target_url, total_clicks, last_clicked_at, created_at`,
      [code, url]
    );

    const row = insert.rows[0];
    const base = process.env.BASE_URL || '';

    res.status(201).json({
      id: row.id,
      code: row.code,
      shortUrl: `${base}/${row.code}`,
      targetUrl: row.target_url,
      totalClicks: row.total_clicks,
      lastClickedAt: row.last_clicked_at,
      createdAt: row.created_at
    });
  } catch (err) {
    console.error('POST /api/links error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/links
 * List all links
 */
router.get('/links', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, code, target_url, total_clicks, last_clicked_at, created_at
       FROM short_links
       ORDER BY created_at DESC`
    );

    const base = process.env.BASE_URL || '';

    const data = result.rows.map((row) => ({
      id: row.id,
      code: row.code,
      shortUrl: `${base}/${row.code}`,
      targetUrl: row.target_url,
      totalClicks: row.total_clicks,
      lastClickedAt: row.last_clicked_at,
      createdAt: row.created_at
    }));

    res.json(data);
  } catch (err) {
    console.error('GET /api/links error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/links/:code
 * Stats for single code
 */
router.get('/links/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const result = await db.query(
      `SELECT id, code, target_url, total_clicks, last_clicked_at, created_at
       FROM short_links
       WHERE code = $1`,
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    const row = result.rows[0];
    const base = process.env.BASE_URL || '';

    res.json({
      id: row.id,
      code: row.code,
      shortUrl: `${base}/${row.code}`,
      targetUrl: row.target_url,
      totalClicks: row.total_clicks,
      lastClickedAt: row.last_clicked_at,
      createdAt: row.created_at
    });
  } catch (err) {
    console.error('GET /api/links/:code error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/links/:code
 */
router.delete('/links/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const result = await db.query(
      `DELETE FROM short_links WHERE code = $1 RETURNING id`,
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    return res.status(204).send();
  } catch (err) {
    console.error('DELETE /api/links/:code error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
