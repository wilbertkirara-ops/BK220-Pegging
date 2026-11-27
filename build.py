# Builds index.html from index.template.html. Usage: python3 build.py [SYNC_URL]
import sys, json
url = sys.argv[1] if len(sys.argv) > 1 else ""
s = open("index.template.html").read().replace("__TOWERS__", open("towers.json").read()).replace("__SYNC_URL__", url)
open("index.html", "w").write(s); print("index.html built", "with server" if url else "without server URL")
