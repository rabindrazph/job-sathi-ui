import {useCallback, useEffect, useState} from "react";
import {authFetch} from "./AuthFetch";


/* ─── Design tokens ───────────────────────────────────────────────── */
const C = {
    bg:           "#080C14",
    surface:      "#0E1420",
    surfaceHover: "#131926",
    border:       "rgba(255,255,255,0.06)",
    text:         "#E8EDF5",
    muted:        "#5A6882",
    subtle:       "#3A4558",

    indigo:       "#6875F5",
    indigoDim:    "rgba(104,117,245,0.12)",
    indigoBorder: "rgba(104,117,245,0.30)",

    emerald:      "#34D399",
    emeraldDim:   "rgba(52,211,153,0.10)",
    emeraldBorder:"rgba(52,211,153,0.25)",

    amber:        "#FBBF24",
    amberDim:     "rgba(251,191,36,0.10)",
    amberBorder:  "rgba(251,191,36,0.25)",

    rose:         "#FB7185",
    roseDim:      "rgba(251,113,133,0.10)",
    roseBorder:   "rgba(251,113,133,0.25)",

    sky:          "#38BDF8",
    skyDim:       "rgba(56,189,248,0.08)",
    skyBorder:    "rgba(56,189,248,0.20)",
};

const MONO = "'DM Mono','SF Mono','Fira Code',monospace";
const SANS = "'DM Sans',sans-serif";

/* ─── Global styles (injected once) ──────────────────────────────── */
const STYLE_ID = "ats-admin-v3";
if (!document.getElementById(STYLE_ID)) {
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=DM+Sans:wght@300;400;500;600&display=swap');
    @keyframes fadeUp  { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
    @keyframes shimmer { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
    @keyframes pdot    { 0%,100%{opacity:1} 50%{opacity:.3} }
    @keyframes slideIn { from{opacity:0;transform:scale(.96) translateY(8px)} to{opacity:1;transform:scale(1) translateY(0)} }
    .ats-row:hover  { background:${C.surfaceHover}!important; }
    .ats-row        { transition:background 140ms ease; }
    .ats-del:hover  { background:rgba(251,113,133,.18)!important; border-color:rgba(251,113,133,.5)!important; }
    .ats-del        { transition:background 140ms ease,border-color 140ms ease; }
    .ats-srch:focus { outline:none; border-color:${C.indigoBorder}!important; box-shadow:0 0 0 3px rgba(104,117,245,.10); }
    .ats-lo:hover   { background:rgba(251,113,133,.14)!important; }
    .ats-lo         { transition:background 140ms ease; }
    .ats-tab        { transition:color 140ms ease,border-color 140ms ease; }
    .ats-ref:hover  { opacity:.65!important; }
    .ats-ref        { transition:opacity 140ms ease; }
    .ats-pill:hover { opacity:.8!important; }
    .ats-pill       { transition:opacity 140ms ease; }
    .ats-mbg        { animation:fadeUp 160ms ease forwards; }
    .ats-mbox       { animation:slideIn 200ms ease forwards; }
  `;
    document.head.appendChild(s);
}

/* ════════════════════════════════════════════════════════════════════
   SHARED PRIMITIVES
════════════════════════════════════════════════════════════════════ */

function SkeletonRow({ cols = 5 }) {
    const bg = `linear-gradient(90deg,${C.surface} 25%,rgba(255,255,255,.04) 50%,${C.surface} 75%)`;
    const ws  = [24,120,160,60,64,80,80];
    return (
        <tr>
            {Array.from({length:cols}).map((_,i) => (
                <td key={i} style={{padding:"14px 16px"}}>
                    <div style={{
                        height:11, width:ws[i]??80, borderRadius:6,
                        background:bg, backgroundSize:"800px 100%",
                        animation:"shimmer 1.6s infinite linear",
                    }}/>
                </td>
            ))}
        </tr>
    );
}

/* ── FIX 1: value != null instead of value ?? "—"
   so that 0 renders as "0" and not "—"           */
function StatCard({ icon, label, value, accent, delay=0, sub }) {
    return (
        <div style={{
            flex:1, minWidth:155,
            background:C.surface, border:`1px solid ${C.border}`,
            borderRadius:14, padding:"20px 22px",
            display:"flex", alignItems:"center", gap:14,
            animation:`fadeUp 400ms ease ${delay}ms both`,
            position:"relative", overflow:"hidden",
        }}>
            <div style={{position:"absolute",top:0,left:0,width:"100%",height:2,background:accent,opacity:.65}}/>
            <div style={{
                width:40,height:40,borderRadius:10,flexShrink:0,
                background:`${accent}18`,border:`1px solid ${accent}30`,
                display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,
            }}>{icon}</div>
            <div>
                <div style={{fontSize:24,fontWeight:500,fontFamily:MONO,color:accent,lineHeight:1,letterSpacing:"-0.5px"}}>
                    {/* ✅ FIX 1: 0 is a valid value — only fall back for null/undefined */}
                    {value != null ? value : "—"}
                </div>
                <div style={{fontSize:11,color:C.muted,marginTop:5,textTransform:"uppercase",letterSpacing:"0.08em",fontFamily:SANS}}>
                    {label}
                </div>
                {sub && <div style={{fontSize:10,color:C.subtle,marginTop:3,fontFamily:MONO}}>{sub}</div>}
            </div>
        </div>
    );
}

function RoleBadge({ isAdmin }) {
    return (
        <span style={{
            display:"inline-flex",alignItems:"center",gap:5,
            padding:"3px 10px",borderRadius:20,fontSize:11,
            fontFamily:MONO,letterSpacing:"0.05em",
            background:isAdmin?C.amberDim:C.emeraldDim,
            color:isAdmin?C.amber:C.emerald,
            border:`1px solid ${isAdmin?C.amberBorder:C.emeraldBorder}`,
        }}>
      <span style={{width:5,height:5,borderRadius:"50%",flexShrink:0,
          background:isAdmin?C.amber:C.emerald,animation:"pdot 2s ease-in-out infinite"}}/>
            {isAdmin?"admin":"user"}
    </span>
    );
}

function AtsBadge({ status }) {
    const ok    = status==="SUCCESS"||status==="PASS"||status===true;
    const color = ok?C.emerald:C.rose;
    const dim   = ok?C.emeraldDim:C.roseDim;
    const bdr   = ok?C.emeraldBorder:C.roseBorder;
    return (
        <span style={{
            display:"inline-flex",alignItems:"center",gap:5,
            padding:"3px 10px",borderRadius:20,fontSize:11,
            fontFamily:MONO,letterSpacing:"0.05em",
            background:dim,color,border:`1px solid ${bdr}`,
        }}>
      <span style={{width:5,height:5,borderRadius:"50%",flexShrink:0,background:color}}/>
            {ok?"pass":"fail"}
    </span>
    );
}

function SearchBar({ value, onChange, placeholder }) {
    return (
        <div style={{position:"relative",flexShrink:0}}>
      <span style={{
          position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",
          fontSize:13,color:C.subtle,pointerEvents:"none",
      }}>⌕</span>
            <input className="ats-srch" value={value} onChange={e=>onChange(e.target.value)}
                   placeholder={placeholder}
                   style={{
                       padding:"8px 12px 8px 30px",width:210,
                       background:C.bg,border:`1px solid ${C.border}`,
                       borderRadius:8,color:C.text,fontSize:13,fontFamily:MONO,
                       transition:"border-color 160ms ease,box-shadow 160ms ease",
                   }}
            />
        </div>
    );
}

function Toast({ msg }) {
    return (
        <div style={{
            position:"fixed",bottom:28,right:28,
            background:C.surface,border:`1px solid ${C.border}`,
            borderRadius:10,padding:"11px 18px",
            fontSize:13,color:C.text,fontFamily:SANS,
            display:"flex",alignItems:"center",gap:8,
            animation:"fadeUp 250ms ease both",zIndex:200,
            boxShadow:"0 8px 32px rgba(0,0,0,0.4)",
        }}>
            <span style={{fontSize:14}}>✓</span>{msg}
        </div>
    );
}

function Modal({ title, sub, onConfirm, onCancel, confirmLabel="Delete" }) {
    return (
        <div className="ats-mbg" style={{
            position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",
            backdropFilter:"blur(4px)",
            display:"flex",alignItems:"center",justifyContent:"center",zIndex:100,
        }}>
            <div className="ats-mbox" style={{
                background:C.surface,border:`1px solid ${C.border}`,
                borderRadius:16,padding:"28px 32px",width:360,textAlign:"left",
            }}>
                <div style={{
                    width:44,height:44,borderRadius:12,
                    background:C.roseDim,border:`1px solid ${C.roseBorder}`,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontSize:20,marginBottom:16,
                }}>🗑️</div>
                <div style={{fontSize:16,fontWeight:600,color:C.text,marginBottom:8,fontFamily:SANS}}>{title}</div>
                {sub && <div style={{fontSize:12,color:C.muted,marginBottom:24,fontFamily:MONO,wordBreak:"break-all"}}>{sub}</div>}
                <div style={{display:"flex",gap:10}}>
                    <button onClick={onCancel} style={{
                        flex:1,padding:"9px 0",background:"transparent",
                        border:`1px solid ${C.border}`,borderRadius:8,
                        color:C.muted,fontSize:13,cursor:"pointer",fontFamily:SANS,fontWeight:500,
                    }}>Cancel</button>
                    <button onClick={onConfirm} style={{
                        flex:1,padding:"9px 0",background:C.roseDim,
                        border:`1px solid ${C.roseBorder}`,borderRadius:8,
                        color:C.rose,fontSize:13,cursor:"pointer",fontFamily:SANS,fontWeight:500,
                    }}>{confirmLabel}</button>
                </div>
            </div>
        </div>
    );
}

function TableCard({ header, footer, error, animDelay=180, children }) {
    return (
        <div style={{
            background:C.surface,border:`1px solid ${C.border}`,
            borderRadius:16,overflow:"hidden",
            animation:`fadeUp 400ms ease ${animDelay}ms both`,
        }}>
            {header && (
                <div style={{
                    padding:"14px 20px",borderBottom:`1px solid ${C.border}`,
                    display:"flex",alignItems:"center",justifyContent:"space-between",
                    gap:12,flexWrap:"wrap",
                }}>{header}</div>
            )}
            {error
                ? <div style={{padding:"20px",color:C.rose,fontSize:13,fontFamily:MONO}}>⚠ {error}</div>
                : children
            }
            {footer && !error && (
                <div style={{
                    padding:"10px 20px",borderTop:`1px solid ${C.border}`,
                    display:"flex",alignItems:"center",justifyContent:"space-between",
                }}>{footer}</div>
            )}
        </div>
    );
}

function TabBar({ active, onChange, tabs }) {
    return (
        <div style={{display:"flex",gap:0,marginBottom:24,borderBottom:`1px solid ${C.border}`}}>
            {tabs.map(t => {
                const on = active===t.key;
                return (
                    <button key={t.key} className="ats-tab" onClick={()=>onChange(t.key)} style={{
                        background:"transparent",border:"none",
                        borderBottom:on?`2px solid ${C.indigo}`:"2px solid transparent",
                        padding:"10px 18px",
                        color:on?C.indigo:C.muted,
                        fontSize:13,fontWeight:on?600:400,
                        fontFamily:SANS,cursor:"pointer",
                        display:"flex",alignItems:"center",gap:7,
                        marginBottom:-1,
                    }}>
                        <span style={{fontSize:14}}>{t.icon}</span>
                        {t.label}
                        {t.count!=null && (
                            <span style={{
                                fontSize:10,fontFamily:MONO,
                                background:on?C.indigoDim:"rgba(255,255,255,0.05)",
                                color:on?C.indigo:C.muted,
                                border:`1px solid ${on?C.indigoBorder:C.border}`,
                                borderRadius:20,padding:"1px 7px",
                            }}>{t.count}</span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════════
   USERS TAB
════════════════════════════════════════════════════════════════════ */
function UsersTab() {
    const [users,    setUsers]    = useState([]);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState("");
    const [search,   setSearch]   = useState("");
    const [deleteId, setDeleteId] = useState(null);
    const [msg,      setMsg]      = useState("");

    const fetchUsers = useCallback(async () => {
        setLoading(true); setError("");
        try {
            const res = await authFetch("http://localhost:8080/api/admin/users");
            if (res.status===403) { setError("Access denied."); return; }
            if (!res.ok)          { setError("Failed to load users."); return; }
            const data = await res.json();
            setUsers(Array.isArray(data)?data:(data.data??[]));
        } catch { setError("Cannot reach server."); }
        finally  { setLoading(false); }
    }, []);

    useEffect(()=>{ fetchUsers(); },[fetchUsers]);

    const handleDelete = async (email) => {
        try {
            const res = await authFetch(`http://localhost:8080/api/admin/users/${email}`,{method:"DELETE"});
            if (res.ok) {
                setUsers(u=>u.filter(x=>x.email!==email));
                setMsg("User removed."); setTimeout(()=>setMsg(""),3000);
            } else setMsg("Delete failed.");
        } catch { setMsg("Cannot reach server."); }
        finally { setDeleteId(null); }
    };

    const filtered   = users.filter(u=>
        (u.name||"").toLowerCase().includes(search.toLowerCase())||
        (u.email||"").toLowerCase().includes(search.toLowerCase())
    );
    const adminCount  = users.filter(u=>u.role==="ADMIN").length;
    const normalUsers = users.length - adminCount;

    const TH = ["#","Name","Email","Role","Action"];
    const TW = ["48px","22%","auto","90px","80px"];

    return (
        <>
            <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:24}}>
                <StatCard icon="◈" label="Total Users" value={users.length} accent={C.indigo}  delay={0}   />
                <StatCard icon="◉" label="Members"     value={normalUsers}  accent={C.emerald} delay={60}  />
                <StatCard icon="◆" label="Admins"      value={adminCount}   accent={C.amber}   delay={120} />
            </div>

            <TableCard
                animDelay={160} error={error}
                header={
                    <>
                        <div>
                            <div style={{fontSize:13,fontWeight:600,color:C.text}}>All Users</div>
                            <div style={{fontSize:11,color:C.muted,marginTop:2,fontFamily:MONO}}>
                                {loading?"—":`${filtered.length} of ${users.length} records`}
                            </div>
                        </div>
                        <SearchBar value={search} onChange={setSearch} placeholder="Search users…"/>
                    </>
                }
                footer={
                    <>
                        <span style={{fontSize:11,color:C.subtle,fontFamily:MONO}}>ats-admin · users</span>
                        <button className="ats-ref" onClick={fetchUsers} style={{
                            background:"transparent",border:"none",
                            color:C.indigo,fontSize:11,cursor:"pointer",fontFamily:MONO,padding:0,
                        }}>↺ refresh</button>
                    </>
                }
            >
                <table style={{width:"100%",borderCollapse:"collapse"}}>
                    <thead>
                    <tr style={{borderBottom:`1px solid ${C.border}`}}>
                        {TH.map((h,i)=>(
                            <th key={h} style={{
                                padding:"10px 16px",textAlign:"left",fontSize:10,
                                fontWeight:500,color:C.muted,letterSpacing:"0.1em",
                                textTransform:"uppercase",fontFamily:MONO,width:TW[i],
                            }}>{h}</th>
                        ))}
                    </tr>
                    </thead>
                    <tbody>
                    {loading
                        ? Array.from({length:5}).map((_,i)=><SkeletonRow key={i} cols={5}/>)
                        : filtered.length===0
                            ? <tr><td colSpan={5} style={{padding:"48px",textAlign:"center",color:C.muted,fontSize:13,fontFamily:MONO}}>No users found.</td></tr>
                            : filtered.map((u,i)=>{
                                const isAdmin=u.role==="ADMIN";
                                return (
                                    <tr key={u.email} className="ats-row" style={{borderBottom:`1px solid ${C.border}`}}>
                                        <td style={{padding:"14px 16px",fontFamily:MONO,fontSize:12,color:C.subtle}}>{String(i+1).padStart(2,"0")}</td>
                                        <td style={{padding:"14px 16px",fontSize:13,fontWeight:500}}>{u.name||<span style={{color:C.muted}}>—</span>}</td>
                                        <td style={{padding:"14px 16px",fontSize:12,fontFamily:MONO,color:C.muted}}>{u.email}</td>
                                        <td style={{padding:"14px 16px"}}><RoleBadge isAdmin={isAdmin}/></td>
                                        <td style={{padding:"14px 16px"}}>
                                            {!isAdmin&&(
                                                <button className="ats-del" onClick={()=>setDeleteId(u.email)} style={{
                                                    background:C.roseDim,border:`1px solid ${C.roseBorder}`,
                                                    borderRadius:6,padding:"5px 12px",
                                                    color:C.rose,fontSize:11,cursor:"pointer",fontFamily:MONO,
                                                }}>rm</button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                    }
                    </tbody>
                </table>
            </TableCard>

            {msg      && <Toast msg={msg}/>}
            {deleteId && (
                <Modal
                    title="Remove user?"
                    sub={deleteId}
                    confirmLabel="Delete"
                    onConfirm={()=>handleDelete(deleteId)}
                    onCancel={()=>setDeleteId(null)}
                />
            )}
        </>
    );
}

/* ════════════════════════════════════════════════════════════════════
   RESUMES TAB
════════════════════════════════════════════════════════════════════ */
function ResumesTab() {
    const [summary, setSummary] = useState(null);
    const [resumes, setResumes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState("");
    const [search,  setSearch]  = useState("");
    const [filter,  setFilter]  = useState("ALL");
    const [delId,   setDelId]   = useState(null);
    const [msg,     setMsg]     = useState("");

    const fetchAll = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            // ── 1. Summary ────────────────────────────────────────────
            const sRes = await authFetch("http://localhost:8080/api/admin/resumes/summary");
            if (!sRes.ok) { setError("Failed to load resume summary."); return; }
            const sData = await sRes.json();   // consume body exactly once
            setSummary(sData);

            // ── 2. Resume list ────────────────────────────────────────
            const lRes = await authFetch("http://localhost:8080/api/admin/resumes");
            if (!lRes.ok) { setError("Failed to load resume list."); return; }
            const lData = await lRes.json();
            setResumes(Array.isArray(lData) ? lData : (lData.data ?? []));

        } catch (err) {
            console.error(err);
            setError("Cannot reach server.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(()=>{ fetchAll(); },[fetchAll]);

    const handleDelete = async (id) => {
        try {
            const res = await authFetch(`http://localhost:8080/api/admin/resumes/${id}`,{method:"DELETE"});
            if (res.ok) {
                setResumes(r=>r.filter(x=>(x.id??x.resumeId)!==id));
                setMsg("Resume deleted."); setTimeout(()=>setMsg(""),3000);
            } else setMsg("Delete failed.");
        } catch { setMsg("Cannot reach server."); }
        finally { setDelId(null); }
    };

    const passRate = summary && summary.totalUpload > 0
        ? Math.round((summary.atsSuccess / summary.totalUpload) * 100)
        : null;

    const isPass = (status) =>
        status==="SUCCESS"||status==="PASS"||status===true;

    const filtered = resumes.filter(r => {
        const s      = r.atsStatus||r.status||"";
        const mSrch  =
            (r.userName||r.name||"").toLowerCase().includes(search.toLowerCase())||
            (r.userEmail||r.email||"").toLowerCase().includes(search.toLowerCase())||
            (r.fileName||r.filename||"").toLowerCase().includes(search.toLowerCase());
        const mFilt  = filter==="ALL"?true:filter==="SUCCESS"?isPass(s):!isPass(s);
        return mSrch && mFilt;
    });

    const fmtDate = (v) => {
        if (!v) return "—";
        try { return new Date(v).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}); }
        catch { return v; }
    };

    const TH = ["#","User","Email","File","ATS","Uploaded","Action"];
    const TW = ["44px","15%","18%","18%","90px","110px","72px"];

    function FilterPill({ label, val }) {
        const on = filter===val;
        return (
            <button className="ats-pill" onClick={()=>setFilter(val)} style={{
                padding:"4px 12px",borderRadius:20,fontSize:11,fontFamily:MONO,cursor:"pointer",
                background:on?C.indigoDim:"transparent",
                color:on?C.indigo:C.muted,
                border:`1px solid ${on?C.indigoBorder:C.border}`,
            }}>{label}</button>
        );
    }

    return (
        <>
            {/* summary stats */}
            <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:20}}>
                {/* ✅ FIX 2: was summary?.name — correct field is totalUpload */}
                <StatCard icon="📄" label="Total Uploads" value={summary?.totalUpload} accent={C.indigo}  delay={0}   />
                <StatCard icon="✓"  label="ATS Passed"    value={summary?.atsSuccess}  accent={C.emerald} delay={60}
                          sub={passRate!=null?`${passRate}% pass rate`:undefined}
                />
                <StatCard icon="✗"  label="ATS Failed"    value={summary?.atsFailed}   accent={C.rose}    delay={120} />
            </div>

            {/* pass-rate progress bar */}
            {!loading && summary && summary.totalUpload > 0 && (
                <div style={{
                    background:C.surface,border:`1px solid ${C.border}`,
                    borderRadius:12,padding:"13px 20px",marginBottom:20,
                    animation:"fadeUp 400ms ease 100ms both",
                    display:"flex",alignItems:"center",gap:14,
                }}>
          <span style={{fontSize:11,color:C.muted,fontFamily:MONO,whiteSpace:"nowrap",minWidth:90}}>
            ATS pass rate
          </span>
                    <div style={{flex:1,height:5,background:"rgba(255,255,255,0.06)",borderRadius:99,overflow:"hidden"}}>
                        <div style={{
                            height:"100%",width:`${passRate}%`,borderRadius:99,
                            background:`linear-gradient(90deg,${C.emerald},${C.indigo})`,
                            transition:"width 700ms ease",
                        }}/>
                    </div>
                    <span style={{fontSize:12,fontFamily:MONO,color:C.emerald,fontWeight:500,minWidth:34,textAlign:"right"}}>
            {passRate}%
          </span>
                    <div style={{display:"flex",gap:16,marginLeft:8}}>
                        {[
                            {label:"pass",color:C.emerald,val:summary.atsSuccess},
                            {label:"fail",color:C.rose,   val:summary.atsFailed},
                        ].map(it=>(
                            <div key={it.label} style={{display:"flex",alignItems:"center",gap:5}}>
                                <span style={{width:6,height:6,borderRadius:"50%",background:it.color,flexShrink:0}}/>
                                <span style={{fontSize:11,fontFamily:MONO,color:C.muted}}>{it.label}</span>
                                <span style={{fontSize:11,fontFamily:MONO,color:it.color,fontWeight:500}}>{it.val}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* table */}
            <TableCard
                animDelay={180} error={error}
                header={
                    <>
                        <div>
                            <div style={{fontSize:13,fontWeight:600,color:C.text}}>Resume Records</div>
                            <div style={{fontSize:11,color:C.muted,marginTop:2,fontFamily:MONO}}>
                                {loading?"—":`${filtered.length} of ${resumes.length} records`}
                            </div>
                        </div>
                        <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                            <FilterPill label="all"    val="ALL"     />
                            <FilterPill label="passed" val="SUCCESS" />
                            <FilterPill label="failed" val="FAILED"  />
                            <SearchBar value={search} onChange={setSearch} placeholder="Search resumes…"/>
                        </div>
                    </>
                }
                footer={
                    <>
                        <span style={{fontSize:11,color:C.subtle,fontFamily:MONO}}>ats-admin · resumes</span>
                        <button className="ats-ref" onClick={fetchAll} style={{
                            background:"transparent",border:"none",
                            color:C.indigo,fontSize:11,cursor:"pointer",fontFamily:MONO,padding:0,
                        }}>↺ refresh</button>
                    </>
                }
            >
                <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",minWidth:760}}>
                        <thead>
                        <tr style={{borderBottom:`1px solid ${C.border}`}}>
                            {TH.map((h,i)=>(
                                <th key={h} style={{
                                    padding:"10px 16px",textAlign:"left",fontSize:10,
                                    fontWeight:500,color:C.muted,letterSpacing:"0.1em",
                                    textTransform:"uppercase",fontFamily:MONO,width:TW[i],
                                    whiteSpace:"nowrap",
                                }}>{h}</th>
                            ))}
                        </tr>
                        </thead>
                        <tbody>
                        {loading
                            ? Array.from({length:5}).map((_,i)=><SkeletonRow key={i} cols={7}/>)
                            : filtered.length===0
                                ? <tr><td colSpan={7} style={{padding:"48px",textAlign:"center",color:C.muted,fontSize:13,fontFamily:MONO}}>No resumes found.</td></tr>
                                : filtered.map((r,i)=>{
                                    const id       = r.id??r.resumeId;
                                    const name     = r.userName||r.name||"—";
                                    const email    = r.userEmail||r.email||"—";
                                    const fileName = r.fileName||r.filename||"—";
                                    const status   = r.atsStatus||r.status||"";
                                    const uploaded = fmtDate(r.uploadedAt||r.createdAt||r.uploadDate);

                                    return (
                                        <tr key={id??i} className="ats-row" style={{borderBottom:`1px solid ${C.border}`}}>
                                            <td style={{padding:"13px 16px",fontFamily:MONO,fontSize:12,color:C.subtle}}>
                                                {String(i+1).padStart(2,"0")}
                                            </td>
                                            <td style={{padding:"13px 16px",fontSize:13,fontWeight:500,
                                                maxWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                                                {name}
                                            </td>
                                            <td style={{padding:"13px 16px",fontSize:12,fontFamily:MONO,color:C.muted,
                                                maxWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                                                {email}
                                            </td>
                                            <td style={{padding:"13px 16px"}}>
                                                <div style={{
                                                    display:"inline-flex",alignItems:"center",gap:5,
                                                    background:C.skyDim,border:`1px solid ${C.skyBorder}`,
                                                    borderRadius:6,padding:"3px 9px",
                                                    fontSize:11,fontFamily:MONO,color:C.sky,
                                                    maxWidth:160,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",
                                                }}>
                                                    <span style={{fontSize:10,flexShrink:0}}>📎</span>
                                                    <span style={{overflow:"hidden",textOverflow:"ellipsis"}}>{fileName}</span>
                                                </div>
                                            </td>
                                            <td style={{padding:"13px 16px"}}>
                                                <AtsBadge status={status}/>
                                            </td>
                                            <td style={{padding:"13px 16px",fontSize:12,fontFamily:MONO,color:C.muted,whiteSpace:"nowrap"}}>
                                                {uploaded}
                                            </td>
                                            <td style={{padding:"13px 16px"}}>
                                                <button className="ats-del" onClick={()=>setDelId(id)} style={{
                                                    background:C.roseDim,border:`1px solid ${C.roseBorder}`,
                                                    borderRadius:6,padding:"5px 12px",
                                                    color:C.rose,fontSize:11,cursor:"pointer",fontFamily:MONO,
                                                }}>rm</button>
                                            </td>
                                        </tr>
                                    );
                                })
                        }
                        </tbody>
                    </table>
                </div>
            </TableCard>

            {msg   && <Toast msg={msg}/>}
            {delId != null && (
                <Modal
                    title="Delete resume?"
                    sub={`Resume ID: ${delId}`}
                    confirmLabel="Delete"
                    onConfirm={()=>handleDelete(delId)}
                    onCancel={()=>setDelId(null)}
                />
            )}
        </>
    );
}

/* ════════════════════════════════════════════════════════════════════
   ROOT SHELL
════════════════════════════════════════════════════════════════════ */
export default function Admin({ onLogout }) {
    const [tab, setTab] = useState("users");

    return (
        <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:SANS}}>

            {/* sticky nav */}
            <nav style={{
                height:58,padding:"0 28px",
                display:"flex",alignItems:"center",justifyContent:"space-between",
                borderBottom:`1px solid ${C.border}`,
                background:`${C.surface}cc`,backdropFilter:"blur(12px)",
                position:"sticky",top:0,zIndex:50,
            }}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{
                        width:28,height:28,borderRadius:8,
                        background:C.indigoDim,border:`1px solid ${C.indigoBorder}`,
                        display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,
                    }}>⬡</div>
                    <span style={{fontSize:14,fontWeight:600,letterSpacing:"-0.01em"}}>ATS</span>
                    <span style={{
                        fontSize:11,color:C.muted,
                        borderLeft:`1px solid ${C.border}`,
                        paddingLeft:10,marginLeft:2,fontFamily:MONO,
                    }}>admin console</span>
                </div>

                <button className="ats-lo" onClick={onLogout} style={{
                    background:"transparent",border:`1px solid ${C.border}`,
                    borderRadius:8,padding:"6px 14px",
                    color:C.muted,fontSize:12,cursor:"pointer",
                    fontFamily:SANS,fontWeight:500,
                    display:"flex",alignItems:"center",gap:6,
                }}>
                    <span>↩</span> Logout
                </button>
            </nav>

            {/* body */}
            <div style={{maxWidth:1060,margin:"0 auto",padding:"28px 24px"}}>
                <TabBar
                    active={tab}
                    onChange={setTab}
                    tabs={[
                        {key:"users",   icon:"◉", label:"Users"},
                        {key:"resumes", icon:"📄", label:"Resumes"},
                    ]}
                />
                {tab==="users"   && <UsersTab/>}
                {tab==="resumes" && <ResumesTab/>}
            </div>
        </div>
    );
}