import os
import re
import json
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_FILE = "feed_cache.xml"
NS = {'atom': 'http://www.w3.org/2005/Atom'}

def fetch_xml():
    """Fetches the live XML feed or reads from the local cache if the network fails."""
    try:
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
        
        # Save to cache file for future offline use
        try:
            with open(CACHE_FILE, 'wb') as f:
                f.write(xml_data)
        except Exception as cache_err:
            print(f"Warning: Could not save feed cache: {cache_err}")
            
        return xml_data
    except Exception as e:
        print(f"Error fetching live feed: {e}. Trying to fall back to cache.")
        if os.path.exists(CACHE_FILE):
            with open(CACHE_FILE, 'rb') as f:
                return f.read()
        else:
            raise Exception(f"Failed to fetch release notes and no local cache was found: {e}")

def parse_feed_data(xml_data):
    """Parses the Atom XML feed into structured Python dictionaries."""
    root = ET.fromstring(xml_data)
    entries = []
    
    for entry in root.findall('atom:entry', NS):
        title_elem = entry.find('atom:title', NS)
        title = title_elem.text if title_elem is not None else 'Unknown Date'
        
        updated_elem = entry.find('atom:updated', NS)
        updated = updated_elem.text if updated_elem is not None else ''
        
        link_elem = entry.find('atom:link[@rel="alternate"]', NS)
        if link_elem is None:
            link_elem = entry.find('atom:link', NS)
        link = link_elem.attrib.get('href', '') if link_elem is not None else ''
        
        content_elem = entry.find('atom:content', NS)
        content_html = content_elem.text if content_elem is not None else ''
        
        notes = []
        if content_html:
            parts = re.split(r'<h3>(.*?)</h3>', content_html)
            if len(parts) > 1:
                for i in range(1, len(parts), 2):
                    category = parts[i].strip()
                    content = parts[i+1].strip() if i+1 < len(parts) else ''
                    
                    note_id = f"{title.replace(' ', '_')}_{category}_{i}"
                    
                    notes.append({
                        'id': note_id,
                        'category': category,
                        'content': content
                    })
            else:
                notes.append({
                    'id': f"{title.replace(' ', '_')}_General_0",
                    'category': 'General',
                    'content': content_html
                })
        
        entries.append({
            'date': title,
            'updated': updated,
            'link': link,
            'notes': notes
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    try:
        xml_data = fetch_xml()
        releases = parse_feed_data(xml_data)
        return jsonify({
            'success': True,
            'releases': releases
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/push-to-github', methods=['POST'])
def push_to_github():
    import subprocess
    try:
        # 1. git init
        subprocess.run(["git", "init"], check=True, capture_output=True)
        
        # 2. git branch -M main
        subprocess.run(["git", "branch", "-M", "main"], check=True, capture_output=True)
        
        # 3. git add .
        subprocess.run(["git", "add", "."], check=True, capture_output=True)
        
        # 4. git commit
        # Check if there are changes to commit first to avoid error exit code 1
        status_res = subprocess.run(["git", "status", "--porcelain"], check=True, capture_output=True, text=True)
        if status_res.stdout.strip():
            subprocess.run(["git", "commit", "-m", "Initial commit of BigQuery Release Notes Explorer"], check=True, capture_output=True)
        
        # 5. git remote setup
        subprocess.run(["git", "remote", "remove", "origin"], capture_output=True)
        subprocess.run([
            "git", "remote", "add", "origin", 
            "https://github.com/Vishaltiklu12/BigQuery-event-talks-app.git"
        ], check=True, capture_output=True)
        
        # 6. git push -u origin main
        # We set a timeout in case authentication prompts block
        push_res = subprocess.run(["git", "push", "-u", "origin", "main"], capture_output=True, text=True, timeout=20)
        
        if push_res.returncode == 0:
            return jsonify({
                'success': True,
                'message': 'Successfully initialized repository and pushed to GitHub!'
            })
        else:
            return jsonify({
                'success': False,
                'error': push_res.stderr or push_res.stdout
            }), 400
    except subprocess.TimeoutExpired:
        return jsonify({
            'success': False,
            'error': 'Git push timed out. Please ensure you are authenticated to push to https://github.com/Vishaltiklu12/BigQuery-event-talks-app.git'
        }), 408
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    print("Starting BigQuery Release Notes Web Server...")
    print("Access the web application at http://127.0.0.1:5000")
    app.run(debug=True, host='127.0.0.1', port=5000)
