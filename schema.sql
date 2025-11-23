CREATE TABLE IF NOT EXISTS short_links (
    id SERIAL PRIMARY KEY,
    code VARCHAR(8) UNIQUE NOT NULL,
    target_url TEXT NOT NULL,
    total_clicks INTEGER NOT NULL DEFAULT 0,
    last_clicked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optional index for faster lookups
CREATE INDEX IF NOT EXISTS idx_short_links_code ON short_links (code);