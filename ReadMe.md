# BigQuery Release Notes Hub

A modern, responsive Python Flask web application that fetches the latest Google BigQuery release notes, parses them into structured individual updates, and provides a built-in interactive Twitter/X post composer and validator.

## 🚀 Features

* **Real-time XML Parsing**: Fetches release notes directly from the official Google Cloud feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`).
* **Granular Updates**: Splits release note updates on the same date into individual cards for targeted tracking and sharing.
* **Smart Caching**: Stores data locally in a JSON cache for 1 hour to optimize loading speeds and minimize external API calls.
* **Search & Filters**: Instantly filters release notes by search keyword or category (Feature, Announcement, Breaking, Issue, Change).
* **X / Tweet Composer**:
  * Visual editor styled exactly like a Twitter/X card on Dark Mode.
  * Formatting options (toggles to include Date, Emoji tags, Source Link, and GCP Hashtags).
  * Real-time character limit progress bar (Amber warning at 250+ characters, Red limit at 280+ characters).
  * Copy to Clipboard validation feedback.
  * Integration with X's Web Intent to immediately post the tweet online.
* **Organize Script**: Built-in script (`organize.py`) to organize external files (.jpg, .txt, .mp4, etc.) into designated categories.

## 🛠️ Tech Stack

* **Backend**: Python 3.12+, Flask, Requests, XML parsing
* **Frontend**: HTML5, Vanilla CSS3 (Custom Dark Mode & Glassmorphism design system), Vanilla JavaScript (ES6)

## 📋 Installation & Running

1. Clone or navigate to the project directory:
   ```bash
   cd "BigQuery Release Hub"
   ```

2. Install the python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Start the Flask server:
   ```bash
   python3 app.py
   ```

4. Open your browser and navigate to:
   **[http://127.0.0.1:5001/](http://127.0.0.1:5001/)**

## 📂 Project Structure

```text
BigQuery Release Hub/
├── app.py                     # Main Flask Application
├── requirements.txt           # Python Project Dependencies
├── organize.py                # File Organization Utility Script
├── .release_notes_cache.json  # Cached XML Feed Data
├── templates/
│   └── index.html             # Application HTML Layout
├── static/
│   ├── css/
│   │   └── style.css          # Vanilla CSS Design System
│   └── js/
│       └── main.js            # JavaScript Logic
├── Images/                    # Target folder for images (.jpg, .png, etc.)
├── Documents/                 # Target folder for documents (.txt, etc.)
└── Videos/                    # Target folder for videos (.mp4, etc.)
```
