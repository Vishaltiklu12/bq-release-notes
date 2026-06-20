# BigQuery Release Notes Explorer

A Flask-based web app for browsing Google BigQuery release notes with search, category filters, bookmarks, sharing, CSV export, theme switching, and offline caching.

## Features

- Fetches the official BigQuery release notes feed from Google Cloud
- Falls back to a local XML cache when the network is unavailable
- Parses release notes into structured categories
- Supports instant search across dates, categories, and note content
- Includes category filters with live counts
- Lets users bookmark release-note cards in the browser with `localStorage`
- Supports copy-to-clipboard for individual notes
- Supports quick sharing through tweet links
- Supports CSV export for the currently visible notes
- Supports a persistent dark/light theme toggle
- Ships with a polished single-page UI

## Project Structure

```text
bq-release-notes/
|-- app.py
|-- requirements.txt
|-- feed_cache.xml
|-- templates/
|   `-- index.html
`-- static/
    |-- css/
    |   `-- style.css
    `-- js/
        `-- main.js
```

## Requirements

- Python 3.10+
- `pip`

## Setup

Install dependencies:

```bash
pip install -r requirements.txt
```

## Run Locally

Start the Flask app:

```bash
python app.py
```

Open:

```text
http://127.0.0.1:5000
```

## How It Works

### Server side

- `app.py` serves the HTML frontend
- `app.py` fetches the Atom XML feed from Google Cloud
- The server parses XML into JSON for the frontend
- The server writes a local cache file for offline fallback

### Client side

- `templates/index.html` provides the page structure
- `static/css/style.css` defines the visual design
- `static/js/main.js` handles fetching, filtering, searching, bookmarking, sharing, CSV export, and theme persistence

## API

### `GET /`

Returns the main application page.

### `GET /api/releases`

Returns parsed release-note data:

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

## Notes

- `feed_cache.xml` is used for offline resilience and is ignored by Git.
- The project currently uses Flask plus plain HTML, CSS, and JavaScript only.
- Additional repo walkthrough notes are available in `PROJECT_GUIDE.md`.
- UX follow-up ideas are listed in `UX_IMPROVEMENTS.md`.

## Future Improvements

- Better empty states and user guidance
- Export options for bookmarked notes only
- Last-refreshed timestamps and clearer refresh feedback
- Pagination or virtualized rendering for large feeds
