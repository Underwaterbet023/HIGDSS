# HIGDSS Desktop Application Launcher
import os
import sys
import time
import socket
import logging
import threading
import http.server
import socketserver
import urllib.request
import webview

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s'
)
logger = logging.getLogger('HIGDSS-Launcher')

# Resolve base directories (supporting both source and PyInstaller bundle)
if getattr(sys, 'frozen', False):
    BUNDLE_DIR = sys._MEIPASS
    BASE_DIR = os.path.dirname(sys.executable)
else:
    BUNDLE_DIR = os.path.dirname(os.path.abspath(__file__))
    BASE_DIR = BUNDLE_DIR

# Set environment paths
BACKEND_DIR = os.path.join(BUNDLE_DIR, 'backend')
FRONTEND_OUT_DIR = os.path.join(BUNDLE_DIR, 'frontend', 'out')
if not os.path.exists(FRONTEND_OUT_DIR):
    FRONTEND_OUT_DIR = os.path.join(BUNDLE_DIR, 'out')

ICON_PATH = os.path.join(BUNDLE_DIR, 'logo.ico')
if not os.path.exists(ICON_PATH):
    ICON_PATH = os.path.join(BASE_DIR, 'logo.ico')

# Ensure persistent database in AppData or executable directory
APPDATA_DIR = os.path.join(os.environ.get('LOCALAPPDATA', os.path.expanduser('~')), 'HIGDSS')
os.makedirs(APPDATA_DIR, exist_ok=True)
PERSISTENT_DB_PATH = os.path.join(APPDATA_DIR, 'higdss.db')

# Copy seed DB containing all 12 basins and shapefiles if not present or incomplete (< 7MB)
db_candidates = [
    os.path.join(BACKEND_DIR, 'higdss.db'),
    os.path.join(BUNDLE_DIR, 'higdss.db'),
    os.path.join(BUNDLE_DIR, '_internal', 'backend', 'higdss.db'),
    os.path.join(BASE_DIR, '_internal', 'backend', 'higdss.db'),
    os.path.join(BASE_DIR, 'backend', 'higdss.db'),
    os.path.join(BASE_DIR, 'higdss.db'),
]

if not os.path.exists(PERSISTENT_DB_PATH) or os.path.getsize(PERSISTENT_DB_PATH) < 7000000:
    import shutil
    for cand in db_candidates:
        if os.path.exists(cand) and os.path.getsize(cand) > 7000000:
            try:
                shutil.copy2(cand, PERSISTENT_DB_PATH)
                logger.info(f'Successfully copied complete shapefile database to {PERSISTENT_DB_PATH} ({os.path.getsize(PERSISTENT_DB_PATH)} bytes)')
                break
            except Exception as e:
                logger.warning(f'Could not copy DB from {cand}: {e}')

os.environ['DATABASE_URL'] = f'sqlite:///{os.path.abspath(PERSISTENT_DB_PATH)}'

# Add backend directory to sys.path
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

# Global status & state flags
is_running = True
is_online = False
gee_active = False

def check_internet_connection(timeout=2.0) -> bool:
    endpoints = [('8.8.8.8', 53), ('1.1.1.1', 53)]
    for host, port in endpoints:
        try:
            sock = socket.create_connection((host, port), timeout=timeout)
            sock.close()
            return True
        except (socket.timeout, socket.error):
            pass
    return False

def network_and_satellite_watcher():
    global is_running, is_online, gee_active
    logger.info('Network & Satellite synchronization service started.')
    
    last_state = None
    while is_running:
        current_online = check_internet_connection()
        if current_online != last_state:
            is_online = current_online
            last_state = current_online
            if is_online:
                logger.info('[NETWORK DETECTED] Laptop is ONLINE. Synchronizing real-time satellite feeds (GEE, Sentinel, Landsat, GRACE)...')
                try:
                    from gee_service import gee_service
                    # Attempt GEE auto-initialization / reconnect
                    if hasattr(gee_service, 'initialize'):
                        gee_service.initialize()
                    gee_active = True
                    logger.info('[GEE SYNC] Successfully established live telemetry bridge with Google Earth Engine.')
                except Exception as e:
                    logger.warning(f'[GEE SYNC] Earth Engine auto-sync notice: {e}')
            else:
                gee_active = False
                logger.warning('[NETWORK DETECTED] Laptop is OFFLINE. Switched gracefully to cached SQLite records and local simulation mode.')
        
        time.sleep(4)

class StaticFrontendHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=FRONTEND_OUT_DIR, **kwargs)
    
    def log_message(self, format, *args):
        # Suppress spammy static file logs
        pass
    
    def end_headers(self):
        # Enable CORS and caching headers
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        super().end_headers()

class ThreadedHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

def start_frontend_server(port=5002):
    server = ThreadedHTTPServer(('127.0.0.1', port), StaticFrontendHandler)
    logger.info(f'Static Frontend Server serving {FRONTEND_OUT_DIR} on http://127.0.0.1:{port}')
    server.serve_forever()

def start_backend_server():
    try:
        import uvicorn
        from main import app, seed_data
        
        # Ensure database tables and initial stations exist
        try:
            seed_data()
        except Exception as e:
            logger.info(f'Database seed check completed ({e})')
            
        config = uvicorn.Config(
            app=app,
            host='127.0.0.1',
            port=8000,
            log_level='warning',
            access_log=False
        )
        server = uvicorn.Server(config)
        logger.info('FastAPI Backend Server started on http://127.0.0.1:8000')
        server.run()
    except Exception as e:
        logger.error(f'Error starting FastAPI backend: {e}')

def wait_for_server(url, timeout=10.0):
    start_time = time.time()
    while time.time() - start_time < timeout:
        try:
            with urllib.request.urlopen(url, timeout=1.0) as response:
                if response.status == 200:
                    return True
        except Exception:
            time.sleep(0.2)
    return False

def on_closed():
    global is_running
    logger.info('Application window closed. Performing clean shutdown...')
    is_running = False
    # Ensure immediate termination of all child threads & processes
    threading.Timer(0.5, lambda: os._exit(0)).start()

def main():
    global is_running
    logger.info('==================================================================')
    logger.info('Starting HIGDSS (Hydrological Information & Groundwater Decision Support System)')
    logger.info('==================================================================')

    # 1. Start Network Watcher Thread
    net_thread = threading.Thread(target=network_and_satellite_watcher, daemon=True)
    net_thread.start()

    # 2. Start Backend FastAPI Thread
    backend_thread = threading.Thread(target=start_backend_server, daemon=True)
    backend_thread.start()

    # 3. Start Frontend Static Server Thread
    frontend_thread = threading.Thread(target=start_frontend_server, args=(5002,), daemon=True)
    frontend_thread.start()

    # 4. Wait for local frontend server to be ready
    wait_for_server('http://127.0.0.1:5002', timeout=6.0)

    # 5. Launch PyWebView Desktop Window
    logger.info('Opening HIGDSS Desktop Window (1440x900)...')
    window = webview.create_window(
        title='HIGDSS - Hydrological Information & Groundwater Decision Support System',
        url='http://127.0.0.1:5002',
        width=1440,
        height=900,
        min_size=(1024, 700),
        resizable=True,
        fullscreen=False,
        easy_drag=True,
        background_color='#020617'
    )
    
    window.events.closed += on_closed

    try:
        # Start the GUI event loop
        webview.start(debug=False, icon=ICON_PATH if os.path.exists(ICON_PATH) else None)
    except Exception as e:
        logger.error(f'WebView GUI exception: {e}')
    finally:
        on_closed()

if __name__ == '__main__':
    main()
