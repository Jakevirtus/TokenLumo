from pathlib import Path
import shutil
import subprocess
import sys

if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    node = shutil.which("node")
    if not node:
        sys.exit("Установите Node.js 22 или новее и перезапустите PyCharm.")
    raise SystemExit(subprocess.call([node, str(root / "scripts" / "start.mjs"), *sys.argv[1:]], cwd=root))
