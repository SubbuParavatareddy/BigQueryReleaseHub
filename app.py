import os
import re
import html
import json
import time
import requests
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

CACHE_FILE = ".release_notes_cache.json"
CACHE_EXPIRY = 3600  # 1 hour in seconds
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_html_to_text(html_content):
    if not html_content:
        return ""
    # Convert list items
    text = html_content
    text = re.sub(r'<li[^>]*>', '- ', text)
    text = re.sub(r'</li>', '\n', text)
    text = re.sub(r'</p>', '\n\n', text)
    text = re.sub(r'<br\s*/?>', '\n', text)
    # Inline code
    text = re.sub(r'<code[^>]*>(.*?)</code>', r'`\1`', text, flags=re.DOTALL)
    # Remove all other HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    # Unescape HTML entities
    text = html.unescape(text)
    # Clean up lines
    lines = []
    for line in text.split('\n'):
        cleaned = re.sub(r'[ \t]+', ' ', line).strip()
        if cleaned:
            lines.append(cleaned)
    return '\n'.join(lines)

def split_content_into_updates(content, date, link):
    if not content:
        return []
    
    parts = re.split(r'(<h3[^>]*>.*?</h3>)', content, flags=re.IGNORECASE)
    updates = []
    current_type = "Update"
    
    i = 0
    while i < len(parts):
        part = parts[i].strip()
        if not part:
            i += 1
            continue
        
        # Check if it matches h3 header
        header_match = re.match(r'<h3[^>]*>(.*?)</h3>', part, flags=re.IGNORECASE | re.DOTALL)
        if header_match:
            current_type = header_match.group(1).strip()
            if i + 1 < len(parts):
                body = parts[i+1].strip()
                updates.append({
                    'id': f"{date.replace(' ', '_')}_{current_type}_{i}",
                    'type': current_type,
                    'html': body,
                    'text': clean_html_to_text(body),
                    'date': date,
                    'link': link
                })
                i += 2
            else:
                i += 1
        else:
            updates.append({
                'id': f"{date.replace(' ', '_')}_{current_type}_{i}",
                'type': current_type,
                'html': part,
                'text': clean_html_to_text(part),
                'date': date,
                'link': link
            })
            i += 1
            
    return updates

def fetch_and_parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        root = ET.fromstring(response.content)
        namespace = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', namespace):
            title_elem = entry.find('atom:title', namespace)
            date = title_elem.text if title_elem is not None else "Unknown Date"
            
            updated_elem = entry.find('atom:updated', namespace)
            updated = updated_elem.text if updated_elem is not None else ""
            
            link_elem = entry.find("atom:link[@rel='alternate']", namespace)
            link = link_elem.get('href') if link_elem is not None else ""
            
            content_elem = entry.find('atom:content', namespace)
            content = content_elem.text if content_elem is not None else ""
            
            # Split the HTML content into multiple updates per day
            day_updates = split_content_into_updates(content, date, link)
            entries.extend(day_updates)
            
        return {
            "status": "success",
            "timestamp": time.time(),
            "data": entries
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e),
            "timestamp": 0,
            "data": []
        }

def get_release_notes(force_refresh=False):
    # Check cache first
    if not force_refresh and os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, 'r') as f:
                cached_data = json.load(f)
                # Check if cache is still valid
                if time.time() - cached_data.get('timestamp', 0) < CACHE_EXPIRY:
                    return cached_data
        except Exception:
            pass # fallback to fetching if cache reading fails
            
    # Fetch and cache
    result = fetch_and_parse_feed()
    if result["status"] == "success":
        try:
            with open(CACHE_FILE, 'w') as f:
                json.dump(result, f)
        except Exception:
            pass
            
    return result

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def api_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    result = get_release_notes(force_refresh=force_refresh)
    return jsonify(result)

if __name__ == '__main__':
    app.run(debug=True, port=5001)
