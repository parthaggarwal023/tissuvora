"""Start a local-only preview. No third-party Python packages needed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser
handler = partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parent/'public'))
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server:
    url=f'http://127.0.0.1:{server.server_port}/#research-workspace'
    print('Tissuvora is available at',url,'until you press Ctrl+C.',flush=True)
    webbrowser.open(url)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
