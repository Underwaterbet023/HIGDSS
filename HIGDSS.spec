# -*- mode: python ; coding: utf-8 -*-
import sys
import os
from PyInstaller.utils.hooks import collect_data_files, collect_submodules

block_cipher = None

base_dir = os.path.abspath(os.getcwd())

datas = [
    (os.path.join(base_dir, 'frontend', 'out'), os.path.join('frontend', 'out')),
    (os.path.join(base_dir, 'backend'), 'backend'),
    (os.path.join(base_dir, 'backend', 'higdss.db'), 'backend'),
    (os.path.join(base_dir, 'backend', 'higdss.db'), '.'),
    (os.path.join(base_dir, 'logo.ico'), '.'),
    (os.path.join(base_dir, 'logo.png'), '.'),
    (os.path.join(base_dir, 'real_metrics.json'), '.'),
]

# Optional shapefile zips and backend files if exist
if os.path.exists(os.path.join(base_dir, 'backend', '.google_earth_engine_key.json')):
    datas.append((os.path.join(base_dir, 'backend', '.google_earth_engine_key.json'), 'backend'))
if os.path.exists(os.path.join(base_dir, 'hybas_lake_as_lev01-12_v1c.zip')):
    datas.append((os.path.join(base_dir, 'hybas_lake_as_lev01-12_v1c.zip'), '.'))
if os.path.exists(os.path.join(base_dir, 'hybas_as_lev01-12_v1c.zip')):
    datas.append((os.path.join(base_dir, 'hybas_as_lev01-12_v1c.zip'), '.'))

# Collect dynamic data files
datas += collect_data_files('webview')
datas += collect_data_files('uvicorn')
datas += collect_data_files('fastapi')
datas += collect_data_files('xgboost')
datas += collect_data_files('sklearn')

hiddenimports = [
    'uvicorn',
    'uvicorn.logging',
    'uvicorn.loops',
    'uvicorn.loops.auto',
    'uvicorn.protocols',
    'uvicorn.protocols.http',
    'uvicorn.protocols.http.auto',
    'uvicorn.protocols.http.h11_impl',
    'uvicorn.protocols.http.httptools_impl',
    'uvicorn.protocols.websockets',
    'uvicorn.protocols.websockets.auto',
    'uvicorn.protocols.websockets.wsproto_impl',
    'uvicorn.protocols.websockets.websockets_impl',
    'uvicorn.lifespans',
    'uvicorn.lifespans.auto',
    'uvicorn.lifespans.on',
    'uvicorn.lifespans.off',
    'fastapi',
    'fastapi.middleware.cors',
    'fastapi.responses',
    'starlette',
    'starlette.middleware',
    'starlette.middleware.cors',
    'sqlalchemy',
    'sqlalchemy.dialects.sqlite',
    'pydantic',
    'pydantic_core',
    'websockets',
    'websockets.legacy',
    'websockets.legacy.server',
    'pandas',
    'numpy',
    'scipy',
    'sklearn',
    'xgboost',
    'joblib',
    'PIL',
    'PIL.Image',
    'docx',
    'reportlab',
    'openpyxl',
    'webview',
    'webview.platforms.winforms',
    'webview.platforms.edgechromium',
    'clr_loader',
    'pythonnet',
    'ee',
    'google.auth',
    'googleapiclient',
    'database',
    'models',
    'schemas',
    'gee_service',
    'ml_engine',
    'data_ingestion',
    'data_fusion_engine',
    'report_builder',
    'main'
]

hiddenimports += collect_submodules('sklearn')
hiddenimports += collect_submodules('uvicorn')
hiddenimports += collect_submodules('scipy')

a = Analysis(
    ['launcher.py'],
    pathex=[base_dir, os.path.join(base_dir, 'backend')],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['tkinter', 'unittest', 'test'],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='HIGDSS',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=os.path.join(base_dir, 'logo.ico'),
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='HIGDSS',
)
