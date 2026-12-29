"""T3 quota snapshot, health and measured history. Only prints allowlisted fields."""
import argparse
import json
import time
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

from all_quota_source import ROOT, T3_CMD, _norm_pct, _fetch_dsh_windows, _load_dsh_query
import install

BJ=timezone(timedelta(hours=8))

def when(sec):
    if sec:
        return datetime.fromtimestamp(sec,BJ).isoformat(timespec="seconds")

def epoch(s):
    try:
        return int(datetime.fromisoformat(s.replace("Z","+00:00")).timestamp())
    except (AttributeError,TypeError,ValueError,OverflowError):
        return None

def read(name, default):
    try:
        return json.loads((ROOT/name).read_text(encoding="utf8"))
    except (OSError,ValueError):
        return default

def doctor():
    status=read("status.json",{})
    actual=install.sha(install.target.read_bytes())
    version=read("version.json",{})
    match=actual==version.get("installed")
    return dict(frontend="installed" if match else "stock" if actual==install.stock_sha else "check_required",
                verified_backup=(install.backup/(actual+".original.asar")).exists() and
                install.sha((install.backup/(actual+".original.asar")).read_bytes())==install.stock_sha,
                service=status.get("result","unknown"),last=when(status.get("at")),next=when(status.get("nextAt")),
                stale=time.time()>status.get("nextAt",0)+90,sources=status.get("sources",[]),
                detail=status.get("detail",""),dshAttempts=status.get("dshAttempts",1),
                samples=len(read("samples.json",[])))

def report():
    now=int(time.time())
    accounts=[]
    def add(driver,stamp,items):
        rows=[]
        valid=bool(stamp and 0<=now-stamp<=3600)
        for w in items:
            pct=_norm_pct(w.get("usedPercent"))
            end=epoch(w.get("resetsAt"))
            if pct is None or (end is not None and end<=now):
                valid=False
            rows.append(dict(period=w.get("id") or w.get("kind"),used=pct,
                             left=round(100-pct,3) if pct is not None else None,
                             reset=when(end),minutes=max(0,(end-now+59)//60) if end else None))
        accounts.append(dict(provider=driver,checked=when(stamp),windows=rows,
                             eligible=valid and bool(rows)))
    try:
        doc=json.loads(subprocess.check_output([str(T3_CMD),"usage","limits"],timeout=20,
                       stderr=subprocess.DEVNULL,creationflags=0x08000000))
    except (OSError,subprocess.SubprocessError,ValueError):
        doc={}
    for a in doc.get("accounts") or []:
        limits=a.get("limits") or {}
        add(a.get("driver"),epoch(limits.get("checkedAt")),[] if limits.get("unavailable") else limits.get("windows") or [])
    for source in doc.get("quotaSources") or []:
        if source.get("id")=="dsh-go": continue
        for index,a in enumerate(source.get("accounts") or []):
            add(f"{source.get('id')}/{index+1}",epoch(source.get("checkedAt")),a.get("windows") or [])
    dsh,result=_fetch_dsh_windows(_load_dsh_query())
    add("dsh-go",now if dsh else None,dsh or [])
    valid=[(max(w["used"] for w in a["windows"]),a["provider"]) for a in accounts if a["eligible"]]
    return dict(accounts=accounts,dsh=result,t3="ok" if doc else "unavailable",
                suggestion=min(valid)[1] if valid and min(valid)[0]<90 else None)

def summary(period):
    now=int(time.time())
    start=int(datetime.now(BJ).replace(hour=0,minute=0,second=0,microsecond=0).timestamp()) if period=="today" else now-(86400 if period=="24h" else 604800)
    result={}
    for _,snapshot in read("samples.json",[]):
        for driver,(at,items) in snapshot.items():
            if not start<=at<=now:continue
            for key,value,reset in items:
                if _norm_pct(value) is None:continue
                k=f"{driver}/{key}"
                r=result.setdefault(k,dict(first=when(at),firstPercent=value,peak=value,samples=0))
                if when(at)==r.get("last"):continue
                r.update(last=when(at),lastPercent=value,peak=max(r["peak"],value),samples=r["samples"]+1)
    return dict(period=period,coverage="observed_only",windows=result)

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("command",choices=["now","doctor","today","24h","7d"])
    cmd=parser.parse_args().command
    data=doctor() if cmd=="doctor" else report() if cmd=="now" else summary(cmd)
    print(json.dumps(data,ensure_ascii=False,indent=2))
