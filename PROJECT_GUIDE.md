# BigQuery Release Notes Explorer - Project Guide

This file captures the "understand the codebase" exercise from the Unit 2 repository section.

## Main Features

- Fetches Google BigQuery release notes from the public Atom feed
- Caches the feed locally for offline fallback
- Groups release notes by date and category
- Supports search and category-based filtering
- Supports bookmarks saved in browser storage
- Supports note sharing and copy-to-clipboard utilities
- Supports CSV export of the currently visible notes
- Supports a persistent dark/light theme toggle

## Server Side

Server code lives in [app.py](/C:/Users/ADMIN/OneDrive/Documents/5-Day%20AI%20Agents/agy-cli-projects/bq-release-notes/app.py).

Responsibilities:

- Serve the main page with Flask
- Fetch the BigQuery Atom XML feed
- Cache the feed to `feed_cache.xml`
- Parse feed entries into a JSON structure the frontend can consume
- Return parsed release data from `/api/releases`

Key flow:

1. Browser requests `/`
2. Flask renders `templates/index.html`
3. Frontend JavaScript calls `/api/releases`
4. Flask fetches live XML or falls back to `feed_cache.xml`
5. Flask parses entries into `{ date, updated, link, notes[] }`
6. JSON is returned to the browser

## Client Side

Frontend files:

- [templates/index.html](/C:/Users/ADMIN/OneDrive/Documents/5-Day%20AI%20Agents/agy-cli-projects/bq-release-notes/templates/index.html)
- [static/css/style.css](/C:/Users/ADMIN/OneDrive/Documents/5-Day%20AI%20Agents/agy-cli-projects/bq-release-notes/static/css/style.css)
- [static/js/main.js](/C:/Users/ADMIN/OneDrive/Documents/5-Day%20AI%20Agents/agy-cli-projects/bq-release-notes/static/js/main.js)

Responsibilities:

- Fetch release data from `/api/releases`
- Compute counts and unique categories
- Render date sections and release cards
- Filter by search text and selected categories
- Save bookmarks in `localStorage`
- Copy note text, open tweet sharing, and export visible notes to CSV
- Save the selected theme in `localStorage`

## Sample Request / Response Flow

### Request

The page loads and the frontend runs:

```text
GET /
GET /api/releases
```

### Server response shape

`/api/releases` returns JSON like:

```json
{
  "success": true,
  "releases": [
    {
      "date": "June 10, 2026",
      "updated": "2026-06-10T00:00:00Z",
      "link": "https://cloud.google.com/bigquery/docs/release-notes",
      "notes": [
        {
          "id": "June_10,_2026_Feature_1",
          "category": "Feature",
          "content": "<p>Example content</p>"
        }
      ]
    }
  ]
}
```

### Frontend behavior

The browser then:

1. Stores the response in `rawReleases`
2. Builds category counts and summary stats
3. Applies current search and filter state
4. Renders visible cards into the feed list

## Explain `app.py`

`app.py` has four important pieces:

- `fetch_xml()`: gets the live XML feed and writes the local cache
- `parse_feed_data()`: converts Atom XML into structured release-note dictionaries
- `index()`: serves the main HTML page
- `get_releases()`: returns parsed release data as JSON

One legacy route, `/api/push-to-github`, is unrelated to the release-note experience and exists only as a helper from an earlier setup flow.
