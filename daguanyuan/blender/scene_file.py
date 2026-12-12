"""Save a complete .blend beside its relative library before replacing the published scene."""
import os
import time
import uuid
from pathlib import Path
import bpy

def save_scene(path):
    path=Path(path).resolve()
    temporary=path.with_name(path.stem+"-"+uuid.uuid4().hex+".blend")
    try:
        bpy.ops.wm.save_as_mainfile(filepath=str(temporary),compress=True,copy=True,relative_remap=False)
        for attempt in range(12):
            try:
                os.replace(temporary,path)
                return
            except PermissionError:
                if attempt==11: raise
                time.sleep(.25)
    finally:
        if temporary.exists(): temporary.unlink()
