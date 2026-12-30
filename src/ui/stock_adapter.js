// T3 local quota banner (Plan A · native seamless slim bars + official icons & dynamic plans).
// Uses native T3 quota snapshots. Only UI preferences are persisted.
function JadeQuota({cwd, sources, env}) {
  const providers=Se(y(Xl.providersValueAtom(env))??Yi,cwd)
  const refresh=Jo(Xl.refreshProviders,{reportFailure:false})
  const request=Z.useRef(refresh)
  request.current=refresh
  const ref = Z.useRef(null)
  Z.useEffect(() => {
    const view = jadeMount(ref.current,()=>request.current({environmentId:env,input:{limitsOnly:true,fresh:true}}),oF,{scope:String(env)})
    ref.current.jade = view
    return view.dispose
  }, [env])
  Z.useEffect(() => { ref.current.jade.update(providers, sources) }, [providers,sources,env])
  return (0,$.jsx)("div",{ref,style:{minWidth:0,width:"100%",flex:"0 1 auto",WebkitAppRegion:"no-drag"}})
}
