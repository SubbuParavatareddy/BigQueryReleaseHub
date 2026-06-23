# Project Report: BigQuery Release Notes Hub

This report provides a detailed breakdown of the architecture, data flow, interface design, and codebase structure of the BigQuery Release Notes Hub.

---

## 1. Directory Structure

Below is the complete file layout of the project:

```text
BigQuery Release Hub/
├── app.py                      # Core Python Flask backend
├── requirements.txt            # Python dependencies (Flask & Requests)
├── organize.py                 # Utility script to categorize files by extension
├── .release_notes_cache.json   # Cached JSON response of feed data
├── templates/
│   └── index.html              # Main HTML markup layout
├── static/
│   ├── css/
│   │   └── style.css           # Custom Vanilla CSS Dark Mode stylesheet
│   └── js/
│       └── main.js             # Client-side JavaScript logic
├── Images/                     # Folder to hold organized images (.jpg, .jpeg, .gif)
├── Documents/                  # Folder to hold organized text documents (.txt)
└── Videos/                     # Folder to hold organized video assets (.mp4)
```

---

## 2. Technical Architecture & Components

The application is split into two primary components: a lightweight Python Flask backend and a highly interactive vanilla frontend interface.

```mermaid
graph TD
    subgraph Google GCP
        feed[GCP Atom XML Feed]
    end
    subgraph Flask Backend
        app[app.py App]
        cache[(.release_notes_cache.json)]
    end
    subgraph Browser Frontend
        html[index.html Layout]
        js[main.js Controller]
        css[style.css Styles]
    end
    subgraph Twitter X Integration
        x[X Web Intent Page]
    end

    feed -->|Fetch XML| app
    app -->|Read/Write Cache| cache
    app -->|Serve JSON API| js
    js -->|Render Feed & Filters| html
    js -->|Apply CSS Tokens| css
    js -->|Select Update & Format| js
    js -->|Share Action| x
```

### A. Backend (`app.py`)
1. **Feed Fetching**: Makes an HTTP request using the `requests` library to fetch the XML feed from Google Cloud.
2. **Atom XML Parsing**:
   - Uses the Python standard library `xml.etree.ElementTree` to read the Atom feed namespace (`http://www.w3.org/2005/Atom`).
   - Extracts metadata: dates, timestamps, URLs, and HTML-escaped CDATA content.
3. **Granular Update Splitting**:
   - Google release notes group all updates of a day into a single feed `<entry>` containing various categories.
   - A regular-expression-based parsing function splits the entry text by `<h3>` header markers (e.g. `<h3>Feature</h3>`, `<h3>Announcement</h3>`, `<h3>Breaking</h3>`).
   - This translates a single day's feed item into distinct, structured cards that users can interact with independently.
4. **HTML to Markdown/Text Cleaner**:
   - Standard HTML text contains lists, code tags, and links. A Python parser strips tags and cleans up whitespace, replacing `<code>` with backticks (`` ` ``) and `<li>` with bullets (`- `) to prep the content for a clean plain-text tweet format.
5. **JSON Caching**:
   - Saves parsed data locally with a Unix timestamp to `.release_notes_cache.json`.
   - Subsequent page reloads serve the cached version instantly. The cache expires after 3600 seconds (1 hour). Clicking the refresh button forces the server to fetch and rebuild the cache.

### B. Frontend Layout & CSS (`index.html` & `style.css`)
1. **Design Theme**: Implements a sleek dark mode backdrop (`#090d16`) styled with vibrant indigo, purple, and blue accent gradients.
2. **Glassmorphism Design System**: Containers use semi-transparent background values (`rgba(17, 24, 39, 0.7)`), fine border styles (`rgba(255, 255, 255, 0.08)`), and backdrop filters (`blur(16px)`).
3. **Responsive Grid**:
   - **Desktop Layout**: Uses a two-column CSS Grid template: 70% left column (search, category filter, and release note feed) and 30% right column (sticky tweet composer card).
   - **Mobile Layout**: Re-collapses into a single-column layout. A floating action button opens the Tweet Composer as a full-page modal/sheet.

### C. Client Logic & Twitter Composer (`main.js`)
1. **Dynamic Filtering**:
   - Real-time client-side text filtering as the user types (matches type tag, date, and body text).
   - Dynamic tag filtering based on category pills (Feature, Announcement, Breaking, Issue, Change).
2. **Inter-Component Interaction**:
   - Clicking a release note card highlights the card and triggers the X Composer.
   - The composer compiles the text dynamically based on the active options selected:
     * **Emoji Tag**: Adds category emojis (🟢, 📢, 🚨, ⚠️, 🔄).
     * **Include Date**: Appends the release note date.
     * **Include Source Link**: Appends the official Google documentation URL.
     * **Hashtags**: Appends `#BigQuery #GoogleCloud #GCP`.
3. **Real-time Word Count & Circular Progress**:
   - Tracks text length against the 280-character limit.
   - An SVG-based progress circle draws dynamically using `strokeDashoffset` relative to the current length.
   - Changes colors dynamically: **Blue** (Standard), **Amber** (Warning at 250+ characters), and **Red** (Limit exceeded).
   - Disables the "Tweet on X" button when text is empty or exceeds the limit.
4. **Actions**:
   - **Copy to Clipboard**: Uses the browser Clipboard API to copy the text and plays a checkmark animation on the button to confirm success.
   - **Tweet on X**: Uses `window.open` with a Twitter Web Intent URL (`https://x.com/intent/tweet?text=...`) to instantly load the tweet directly inside X/Twitter.

---

## 3. How to Execute

To launch the project in your local development environment:

```bash
# 1. Enter the project folder
cd "BigQuery Release Hub"

# 2. Start the dev server
python3 app.py
```

Open **[http://127.0.0.1:5001/](http://127.0.0.1:5001/)** in your browser.
