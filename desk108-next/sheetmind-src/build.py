"""Build the updated local workspace using the Store candidate assembler."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).resolve().parent.parent/'store-msix'/'assemble.py'), run_name='__main__')
