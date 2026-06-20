# BigQuery Release Notes Explorer 🚀

A premium, interactive web dashboard built with **Python Flask** and **plain vanilla HTML5, CSS3, and JavaScript**. It retrieves, parses, and formats the official Google BigQuery release notes XML feed in real time.

---

## 🛠️ Features

- **Real-Time Integration:** Fetches release notes directly from the official Google Cloud feed (https://docs.cloud.google.com/feeds/bigquery-release-notes.xml).
- **Offline Caching:** Implements local caching of the feed content. If the network is unavailable, the application falls back gracefully to the cache file.
- **Dynamic Category Filtering:** Extracts all unique categories present in the release notes feed (e.g. *Feature*, *Announcement*, *Issue*, *Breaking*, *Change*) and compiles filter toggles with real-time counts.
- **Instant Search:** Powerful client-side search indexed against date, category, and content.
- **Persistent Bookmarks:** A built-in bookmarking system using browser `localStorage`. Click the star icon on any card to save it, and use the bookmarks panel to jump straight to that note with smooth scrolling and glow highlight transitions.
- **Social Sharing:** Take any release note update, select it, and tweet about it directly with auto-truncation and standard tag insertion support.
- **Premium Dark Theme:** Visual design based on modern, fluid slate gradients, glassmorphism containers (`backdrop-filter`), custom scrollbars, and sleek category-specific glowing hover animations.

---

## 📂 Project Architecture

```text
bq-release-notes/
├── app.py                # Python Flask server (fetches XML and serves JSON API)
├── requirements.txt      # Dependencies list (Flask)
├── feed_cache.xml        # Auto-generated offline XML cache (created on first run)
├── templates/
│   └── index.html        # App layout and semantic HTML outline
└── static/
    ├── css/
    │   └── style.css     # Design system, variables, layouts, and animations
    └── js/
        └── main.js       # Client state, filter logic, storage, sharing and highlights
```

---

## ⚡ How to Run Locally

### 1. Prerequisite: Python
Make sure you have Python 3 installed. You can check this by running:
```bash
python --version
```

### 2. Install Dependencies
Open your command terminal, navigate to the project directory, and install the required library (Flask):
```bash
pip install -r requirements.txt
```

### 3. Start the Server
Run the Flask server:
```bash
python app.py
```

### 4. Open in Browser
Open your browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🎛️ Tech Details

- **Backend:** Flask is used to avoid CORS restrictions when accessing the Google RSS feed directly from client scripts. The feed XML is parsed using Python's standard `xml.etree.ElementTree` and regular expressions.
- **Frontend CSS:** Pure CSS utilizing Custom Properties (CSS variables), Flexbox, CSS Grid, custom web-kit scrollbar configurations, keyframe animations, and `backdrop-filter` for card backgrounds.
- **Frontend JS:** Pure ES6 JavaScript. Uses `fetch()` to call the local Flask API, `Set` for filter toggles, `localStorage` for note bookmark persistence, Twitter Web Intents for sharing, and `scrollIntoView()` with CSS animations for target highlighting.
