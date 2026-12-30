function jadeCreateAdviceModule(ctx) {
  const {
    tr, trPlan, trPeriod, stripOfficial,
    node, svgPaths, body,
    visibleRows, stale, isPoolRow, balanceAmount, peak, countdown, pct,
  } = ctx
  const rowDisp = r => (r && r.key === "balances") ? tr("余额", "Balances") : String((r && r.name) || "")

  function jadePeriodMins(w){
    if(Number.isFinite(w?.windowDurationMins)&&w.windowDurationMins>0)return w.windowDurationMins
    const lbl=String(w?.label||"")
    const wid=String(w?.wid||"").toLowerCase()
    const kind=String(w?.kind||"").toLowerCase()
    if(lbl==="5 小时"||lbl==="CG 5h"||kind==="session"||/(^|[:_-])(5h|five_hour|rolling)($|[:_-])/.test(wid))return 300
    if(lbl==="每日"||kind==="daily"||wid.includes("daily"))return 1440
    if(lbl==="每周"||lbl==="CG 每周"||kind==="weekly"||wid.includes("weekly")||wid.includes("seven_day"))return 10080
    if(lbl==="每月"||kind==="monthly"||wid.includes("monthly"))return 43200
    return null
  }
  function normWinKey(w){
    const s=String(w?.wid||w?.label||"").toLowerCase()
    if(s.includes("3p-5h")||s.includes("3p_5h")||w?.label==="CG 5h")return "3p-5h"
    if(s.includes("3p-weekly")||s.includes("3p_weekly")||w?.label==="CG 每周")return "3p-weekly"
    if(s==="primary"||s.includes("weekly")||s.includes("seven_day")||w?.label==="每周")return "weekly"
    if(s.includes("5h")||s.includes("five_hour")||s.includes("rolling")||s==="session"||w?.label==="5 小时")return "5h"
    if(s.includes("monthly")||w?.label==="每月")return "monthly"
    if(s.includes("daily")||w?.label==="每日")return "daily"
    return s
  }
  const fmtHoursCompact = h => {
    if(!Number.isFinite(h)||h<=0)return ""
    if(h<1)return Math.max(1,Math.round(h*60))+tr("分","m")
    if(h>=48)return (h/24).toFixed(1)+tr("天","d")
    return h.toFixed(1)+"h"
  }
  function computePace(w, rowKey){
    const now=Date.now()
    let elapsedPct=null
    if(Number.isFinite(w.timeLeftPercent)){
      elapsedPct=Math.max(0,Math.min(100,100-w.timeLeftPercent))
    }else if(Number.isFinite(w.reset)){
      const mins=jadePeriodMins(w)
      if(mins){
        const frac=1-(w.reset-now)/(mins*60000)
        elapsedPct=Math.max(0,Math.min(100,frac*100))
      }
    }
    let status=w.pace
    if(!status && elapsedPct!=null && w.value>0){
      const diff=w.value-elapsedPct
      status=diff>12?"ahead":diff<-12?"under":"on"
    }
    let etaText="", canLast=false, etaHours=null
    const pMins = jadePeriodMins(w) || 0
    const isLongCycle = pMins >= 10080 || w.kind === "weekly" || w.kind === "monthly"
    const etaMinUsed = isLongCycle ? 50 : 45
    if(w.value >= etaMinUsed && (status==="ahead"||w.value>=70) && w.value<100 && Number.isFinite(w.reset) && w.reset>now){
      const extraData = ctx.getExtraData()
      const rp=extraData?.history?.recentPoints
      const pKey=rowKey==="dsh-go"?"dsh:opencode":rowKey
      const wKey=normWinKey(w)
      const list=(rp&&(rp[pKey]?.[wKey]||(rowKey==="dsh:opencode"?rp["dsh-go"]?.[wKey]:null)))||[]
      const recent=list.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]<=now+60000&&now-p[0]<=7200000)
      if(recent.length>=2){
        const newest=recent.at(-1)
        let oldest=null
        for(const p of recent){
          const dt=newest[0]-p[0]
          if(dt>=900000 && dt<=7200000 && newest[1]>p[1]){
            const idx=recent.indexOf(p)
            const dropped=recent.slice(idx).some((pt,i,arr)=>i>0&&pt[1]<arr[i-1][1]-2)
            if(!dropped){oldest=p;break}
          }
        }
        if(oldest){
          const dtHr=(newest[0]-oldest[0])/3600000
          const rate=(newest[1]-oldest[1])/dtHr
          if(rate>0.01){
            const hoursToFull=(100-w.value)/rate
            const hoursToReset=(w.reset-now)/3600000
            etaHours=hoursToFull
            if(hoursToFull<hoursToReset){
              etaText=tr("约"+fmtHoursCompact(hoursToFull)+"耗尽","~"+fmtHoursCompact(hoursToFull)+" left")
            }else{
              canLast=true
            }
          }
        }
      }
    }
    return {elapsedPct,status,etaText,canLast,etaHours}
  }
  function adviceData(){
    const remaining = ctx.getRemaining()
    const vRows=visibleRows()
    const allFresh=vRows.filter(r=>r.items.length&&!stale(r))
    const pctFresh=allFresh.filter(r=>!isPoolRow(r))
    if(!allFresh.length)return {tone:"",title:tr("暂无新鲜数据","No fresh data"),text:tr("数据缺失、过期或正在刷新，请稍后再查看调度建议。","Data is missing, stale, or refreshing. Check back shortly.")}
    if(!pctFresh.length){
      const first=allFresh.sort((a,b)=>a.value-b.value)[0]
      return {tone:"",targetKey:first.key,title:tr("积分池可用","Credits available"),text:rowDisp(first)+(first.plan?" "+stripOfficial(trPlan(first.plan)):"")+tr(" 当前可用余额 "," balance ")+balanceAmount(first.items[0])+"。"}
    }
    let dualPoolHint=""
    const dualPoolMap = new Map()
    const effectiveVal = r => {
      const primItems = jadePrimaryItems(r).filter(it => !jadeIsBalanceItem(it))
      if (jadeBrandKind(r.key, r.driver, r.name) === "antigravity" && Array.isArray(r.channels) && r.channels.length > 1) {
        const primCh = r.channels.find(ch => !ch.auxiliary) || r.channels[0]
        const auxCh = r.channels.find(ch => ch.auxiliary)
        if (primCh && auxCh && primCh.items.length && auxCh.items.length) {
          const primPeak = Math.max(...primCh.items.map(it => it.value))
          const auxPeak = Math.max(...auxCh.items.map(it => it.value))
          const primaryPool = { name: primCh.name, peak: primPeak, items: primCh.items }
          const auxPool = { name: auxCh.name, peak: auxPeak, items: auxCh.items }
          dualPoolMap.set(r.key, { primaryPool, auxPool })
          if (primPeak >= 80 && auxPeak <= 25 && !dualPoolHint) {
            dualPoolHint = remaining
              ? tr(
                  r.name + " 的 " + auxPool.name + " 附带池还剩 " + pct(100 - auxPeak) + "，可按需切换。",
                  " " + r.name + "'s " + auxPool.name + " extra pool has " + pct(100 - auxPeak) + " left."
                )
              : tr(
                  r.name + " 的 " + auxPool.name + " 附带池仅用 " + pct(auxPeak) + "，可按需切换。",
                  " " + r.name + "'s " + auxPool.name + " extra pool is only " + pct(auxPeak) + " used."
                )
          }
          return primPeak
        }
      }
      if (!primItems.length) return r.value
      return Math.max(...primItems.map(it => it.value))
    }
    const now=Date.now()
    const resetCandidates=[]
    for(const r of pctFresh){
      if(effectiveVal(r)>=90)continue
      for(const w of jadePrimaryItems(r)){
        if(jadeIsBalanceItem(w)||!Number.isFinite(w.reset)||w.reset<=now)continue
        const remMs=w.reset-now
        const remPct=100-w.value
        if(remMs<=3600000 && remPct>=25){
          resetCandidates.push({r,w,remMs,remPct})
        }
      }
    }
    if(resetCandidates.length){
      resetCandidates.sort((a,b)=>b.remPct-a.remPct||a.remMs-b.remMs)
      const pick=resetCandidates[0]
      const wLbl = trPeriod(pick.w.label)
      return {
        tone:"",
        targetKey:pick.r.key,
        title:tr("优先用完即将重置的 "+pick.r.name, "Use expiring "+pick.r.name),
        text:tr(
          pick.w.fullLabel+" 还剩 "+pct(pick.remPct)+"，"+countdown(pick.w.reset)+"，建议优先消耗避免浪费。",
          wLbl+" has "+pct(pick.remPct)+" left · "+countdown(pick.w.reset)+"."
        )+dualPoolHint,
      }
    }
    const scored=pctFresh.map(r=>{
      const eff=effectiveVal(r)
      const hasAhead=jadePrimaryItems(r).some(w=>!jadeIsBalanceItem(w)&&computePace(w,r.key).status==="ahead")
      return {r,eff,hasAhead,score:eff+(hasAhead?10:0)}
    }).sort((a,b)=>a.score-b.score||a.eff-b.eff)
    const first=scored[0].r,last=pctFresh.slice().sort((a,b)=>b.value-a.value)[0]
    if(scored.every(x=>x.eff>=90))return {tone:"hot",title:tr("建议等待重置","Wait for reset"),text:tr("可用来源均已接近上限，暂时没有更宽裕的选择。","All active sources are near limit.")}
    const dual = dualPoolMap.get(first.key)
    if (dual && dual.primaryPool.peak >= 65 && dual.auxPool.peak <= 25 && first.key === last.key) {
      const paceTag = scored[0].hasAhead ? tr("（偏快）"," (fast)") : ""
      return {
        tone: "warn",
        targetKey: first.key,
        title: tr("切换 ","Switch ") + first.name + " · " + dual.auxPool.name,
        text: remaining
          ? tr(
              first.name + " 的 " + dual.primaryPool.name + " 主池仅剩 " + pct(100 - dual.primaryPool.peak) + paceTag + "，但 " + dual.auxPool.name + " 附带池还剩 " + pct(100 - dual.auxPool.peak) + "，可直接切换。",
              first.name + "'s " + dual.primaryPool.name + " primary pool has " + pct(100 - dual.primaryPool.peak) + paceTag + " left, while " + dual.auxPool.name + " extra pool has " + pct(100 - dual.auxPool.peak) + " left."
            )
          : tr(
              first.name + " 的 " + dual.primaryPool.name + " 主池已用 " + pct(dual.primaryPool.peak) + paceTag + "，但 " + dual.auxPool.name + " 附带池仅用 " + pct(dual.auxPool.peak) + "，可直接切换。",
              first.name + "'s " + dual.primaryPool.name + " primary pool is at " + pct(dual.primaryPool.peak) + paceTag + " used, while " + dual.auxPool.name + " extra pool is only " + pct(dual.auxPool.peak) + " used."
            ),
      }
    }
    const firstPctItems=dual ? dual.primaryPool.items : jadePrimaryItems(first).filter(it=>!jadeIsBalanceItem(it))
    const w=firstPctItems.find(x=>x.value===scored[0].eff)||peak(first)
    const winLabel = w ? ((dual ? dual.primaryPool.name + " " : "") + trPeriod(w.label)) : ""
    const detail=w
      ? (remaining
          ? tr("（"+winLabel+"剩 "+pct(100-w.value)+"）"," ("+winLabel+" "+pct(100-w.value)+" left)")
          : tr("（"+winLabel+"已用 "+pct(w.value)+"）"," ("+winLabel+" "+pct(w.value)+" used)"))
      : ""
    const paceTag=scored[0].hasAhead?tr("（当前增速偏快）"," (fast pace)"):""
    const hintTail = dual && dual.primaryPool.peak >= 65 && dual.auxPool.peak <= 25 ? "" : dualPoolHint
    const text=tr("优先考虑 "+first.name+detail+paceTag+"。","Best headroom: "+first.name+detail+paceTag+".")+hintTail
    if(last.value>=70){
      const prefix = remaining
        ? tr(last.name+" 仅剩 "+pct(100-last.value)+"。",last.name+" only "+pct(100-last.value)+" left. ")
        : tr(last.name+" 峰值已用 "+pct(last.value)+"。",last.name+" peak "+pct(last.value)+" used. ")
      return {tone:"warn",targetKey:first.key,title:tr("优先使用 ","Prefer ")+first.name,text:prefix+text}
    }
    return {tone:"",targetKey:first.key,title:tr("优先使用 ","Prefer ")+first.name,text}
  }
  function advice(){
    const a=adviceData()
    const canJump = !!(a.targetKey && typeof ctx.selectTargetKey === "function")
    const box = node(body, canJump ? "button" : "div", "advice" + (a.tone ? " " + a.tone : "") + (canJump ? " interactive" : ""))
    if (canJump) {
      box.type = "button"
      box.title = tr("点击返回明细并定位", "Click to jump to details")
      box.onclick = () => ctx.selectTargetKey(a.targetKey)
    }
    const ic=node(box,"span","advice-icon")
    svgPaths(ic,"",["M12 3v2","M5.6 5.6 7 7","M18.4 5.6 17 7","M9 14a4 4 0 1 1 6 0c-.7.8-1 1.4-1 2H10c0-.6-.3-1.2-1-2Z","M10 19h4"],13,1.7)
    const content=node(box,"div","advice-body")
    node(content,"div","advice-title",a.title)
    node(content,"div","advice-text note",a.text)
  }
  return { computePace, adviceData, advice }
}
