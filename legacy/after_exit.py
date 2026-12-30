"""One-shot Windows installer. Never closes or launches the application."""
import ctypes, json, os, time, traceback
from ctypes import wintypes as w
import sys
from pathlib import Path
_ROOT = str(Path(__file__).resolve().parent.parent)
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)
from legacy.install import target,backup,build,find_stock,stock_sha,replace,verify,sha

state=backup/"after-exit.json"
def record(status,**fields):
    result=dict(status=status,pid=os.getpid(),time=time.strftime("%F %T"),**fields)
    state.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf8")

def in_use(path):
    api=ctypes.WinDLL("kernel32",use_last_error=True)
    open_file=api.CreateFileW
    open_file.argtypes=[w.LPCWSTR,w.DWORD,w.DWORD,w.LPVOID,w.DWORD,w.DWORD,w.HANDLE]
    open_file.restype=w.HANDLE
    h=open_file(str(path),0x80000000,0,None,3,128,None)
    if h==w.HANDLE(-1).value:
        err=ctypes.get_last_error()
        if err==32:return True
        raise ctypes.WinError(err)
    api.CloseHandle(w.HANDLE(h))
    return False

def main():
    if not __debug__:raise RuntimeError("Assertions required")
    backup.mkdir(exist_ok=True)
    raw=target.read_bytes()
    import install
    install.require_compatible(raw)
    before=sha(raw)
    stock=find_stock(raw)
    new=build(stock)
    original=backup/(sha(new)+".original.asar")
    if not original.exists():
        with original.open("xb") as f:f.write(stock)
    assert sha(original.read_bytes())==stock_sha
    record("waiting",expected=before,backup=str(original),poll_seconds=2)
    del raw
    deadline=time.monotonic()+110
    while in_use(target):
        if time.monotonic()>deadline: raise TimeoutError("Exit timeout")
        if (backup/"cancel").exists():
            record("cancelled")
            return
        time.sleep(2)
    if (backup/"cancel").exists():
        record("cancelled")
        return
    current=target.read_bytes()
    if sha(current)!=before:
        record("version_changed")
        return
    assert target==install.target
    install.switch(current,new,stock)
    record("installed",backup=str(original),installed=sha(new))

if __name__=="__main__":
    try:main()
    except Exception:
        record("failed",error=traceback.format_exc())
        raise
