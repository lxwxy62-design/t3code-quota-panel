import json, os, struct, hashlib, subprocess, sys, tempfile, shutil
from pathlib import Path

_LOCALAPPDATA=Path(os.environ.get("LOCALAPPDATA") or (Path.home()/".local"/"share"))
base=Path(__file__).resolve().parent.parent
target=_LOCALAPPDATA/"Programs/t3code/resources/server.asar"
backup=Path.home()/".t3"/"jade-quota-backups"
asset="apps/server/dist/client/assets/ChatView-C7QGXF8Z.js"
digest="18134442ae2fe7a85bb198f8ea551ef8c585855c4947f87388fe001a596a278a"
stock_sha="3697f07bf1ca9a472b25a7cb06ad0aece6e52272be7f0273555dcb5a0b5fd3ef"

def sha(b):
    return hashlib.sha256(b).hexdigest()

def unpack(raw):
    a,b,c,d=struct.unpack_from("<IIII",raw)
    assert a==4 and b==c+4 and d<=c-4
    tree=json.loads(raw[16:16+d])
    entry=tree
    for key in asset.split("/"):
        entry=entry["files"][key]
    pos=8+b+int(entry["offset"])
    return tree,entry,pos,raw[pos:pos+entry["size"]]

def find_stock(raw):
    if sha(raw)==stock_sha:
        return raw
    if backup.exists():
        for p in sorted(backup.glob("*.original.asar")):
            data=p.read_bytes()
            if sha(data)==stock_sha:
                return data
    raise RuntimeError(f"Stock server.asar backup ({stock_sha[:12]}) not found under {backup}")

def require_compatible(raw):
    if not __debug__:
        raise RuntimeError("Verification requires Python assertions")
    if sha(raw)==stock_sha:
        return
    # Only previously installed, locally backed up builds of this exact T3.
    original=backup/(sha(raw)+".original.asar")
    if not original.is_file() or sha(original.read_bytes())!=stock_sha:
        raise RuntimeError("Unknown T3 build: do not overwrite; revalidate integration first")
    verify(original.read_bytes(),raw,require_source=False)

def build(raw):
    require_compatible(raw)
    stock=find_stock(raw)
    tree,e,pos,old=unpack(stock)
    assert sha(old)==digest, "Unexpected ChatView version. No changes."
    js=old.decode()
    # Append to the script block so its position follows the native card order.
    start='scripts:g.scripts&&t.activeProjectScripts?'
    end=':null,branch:g.branch||g.pullRequests?'
    assert js.count(start)==js.count(end)==1
    a=js.index(start)+len('scripts:')
    b=js.index(end,a)+len(':null')
    js=js[:a]+'(0,$.jsxs)($.Fragment,{children:['+js[a:b]+',(0,$.jsx)(JadeQuota,{env:t.environmentId,sources:t.usage.sources,cwd:t.gitCwd})]})'+js[b:]
    assert 'jadeProviders' not in js and js.count('(JadeQuota,')==1
    payload=(js+"\n"+(base/"quota.js").read_text(encoding="utf8")+"\n").encode()
    with tempfile.TemporaryDirectory() as tmp:
        module=Path(tmp)/"view.mjs"
        module.write_bytes(payload)
        subprocess.run(["node","--check",str(module)],check=True)
    start=8+struct.unpack_from("<I",stock,4)[0]
    delta=len(payload)-len(old)
    def shift(node):
        if "files" in node:
            for child in node["files"].values(): shift(child)
        elif "offset" in node and int(node["offset"])>int(e["offset"]):
            node["offset"]=str(int(node["offset"])+delta)
    shift(tree)
    e["size"]=len(payload)
    integrity=e["integrity"]
    assert len(payload)<integrity["blockSize"]
    integrity.update(hash=sha(payload),blocks=[sha(payload)])
    header=json.dumps(tree,separators=(",",":"),ensure_ascii=False).encode()
    pad=b"\0"*((-len(header))%4)
    size=4+len(header)+len(pad)
    new=struct.pack("<IIII",4,size+4,size,len(header))+header+pad+stock[start:pos]+payload+stock[pos+len(old):]
    verify(stock,new)
    return new

def verify(raw,new,require_source=True):
    stock=find_stock(raw)
    oldtree,entry,pos,old=unpack(stock)
    newtree,e,p,js=unpack(new)
    assert sha(old)==digest and sha(js)==e["integrity"]["hash"]
    assert b"function JadeQuota(" in js
    if require_source: assert (base/"quota.js").read_bytes().replace(b"\r\n",b"\n") in js
    assert stock[8+struct.unpack_from("<I",stock,4)[0]:pos]==new[8+struct.unpack_from("<I",new,4)[0]:p]
    assert stock[pos+len(old):]==new[p+len(js):]
    def check(a,b):
        if "files" in a:
            assert a["files"].keys()==b["files"].keys()
            return sum(check(v,b["files"][k]) for k,v in a["files"].items())
        if a is entry: return 0
        if "offset" in a and int(a["offset"])>int(entry["offset"]):
            a["offset"]=str(int(a["offset"])+len(js)-len(old))
        assert a==b
        return 1
    print("Unchanged entries",check(oldtree,newtree),"ChatView",sha(js))

def replace(target,data,expected):
    assert sha(target.read_bytes())==expected
    with tempfile.NamedTemporaryFile(dir=target.parent,delete=False,suffix=".jade") as f:
        f.write(data)
    path=Path(f.name)
    try:
        shutil.copystat(target,path)
        assert sha(path.read_bytes())==sha(data)
        if sha(target.read_bytes())!=expected: raise RuntimeError("Target changed during staging")
        os.replace(path,target)
    finally:
        path.unlink(missing_ok=True)
    assert sha(target.read_bytes())==sha(data)

def write_manifest(data):
    if target.parent!=_LOCALAPPDATA/"Programs/t3code/resources":
        return
    manifest=Path.home()/".t3/dsh-go-quota/version.json"
    if not manifest.parent.is_dir():
        return
    tmp=manifest.with_suffix(".tmp")
    tmp.write_text(json.dumps({"installed":sha(data),"stock":stock_sha}),encoding="utf8")
    tmp.replace(manifest)

def switch(raw,new,stock):
    require_compatible(raw)
    verify(stock,new)
    try:
        replace(target,new,sha(raw))
        verify(stock,target.read_bytes())
        write_manifest(new)
    except Exception:
        if sha(target.read_bytes())==sha(new):
            replace(target,raw,sha(new))
        raise

if __name__=="__main__":
    if not __debug__: raise RuntimeError("Assertions required")
    mode=sys.argv[1] if len(sys.argv)>1 else "check"
    raw=target.read_bytes()
    require_compatible(raw)
    if mode=="restore":
        stock=find_stock(raw)
        if sha(raw)!=stock_sha: verify(stock,raw,require_source=False)
        if sha(raw)!=stock_sha: replace(target,stock,sha(raw))
        print("Restored",sha(stock))
    elif mode in ("check","install"):
        stock=find_stock(raw)
        new=build(stock)
        print("Built",sha(new),"from stock",sha(stock)[:12],"(target currently",sha(raw)[:12]+")")
        if mode=="install":
            backup.mkdir(exist_ok=True)
            path=backup/(sha(new)+".original.asar")
            if not path.exists():
                with path.open("xb") as f: f.write(stock)
            assert sha(path.read_bytes())==stock_sha
            print("Backup",path)
            switch(raw,new,stock)
            print("Installed",sha(new))
    else: raise ValueError(mode)
