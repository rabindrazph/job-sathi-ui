import { useEffect, useRef, useState } from "react";
import { authFetch } from "./AuthFetch";

/* ── Helpers ── */
const pct = (n) => Math.round(n ?? 0);
const fmt = (n) => (n == null ? "—" : Math.round(n));

function scoreColor(score) {
    if (score >= 80) return "#34d399";
    if (score >= 60) return "#facc15";
    if (score >= 40) return "#fb923c";
    return "#f87171";
}

/* ── ANALYSIS STAGES ── */
const STAGES = [
    { icon: "📄", label: "Extracting text", note: "Parsing PDF structure & sections" },
    { icon: "🔍", label: "Running 16 ATS checks", note: "TF-IDF, keyword match, format" },
    { icon: "📊", label: "Calculating scores", note: "Grammar, verbs, achievements" },
    { icon: "🤖", label: "Generating AI insights", note: "Executive summary & rewrites" },
];
const STAGE_DELAYS = [900, 1400, 1000, 1200];
const STAGE_PCTS = [18, 48, 74, 95];

/* ── DUMMY DATA ── */
const DUMMY_DATA = {
    overallScore: 72, grade: "B", verdict: "Good Resume",
    feedback: "Your resume is well-structured. A few improvements can significantly boost your callback rate.",
    tfidfScore: 68, patternScore: 74, semanticScore: 61,
    readabilityLevel: "Good", readabilityScore: 71, yearsExperience: 3,
    wordCount: 420, fileType: "PDF",
    executiveSummary: "A solid mid-level candidate with good technical depth. Quantified achievements are present but sparse. Consider expanding the skills section with industry keywords.",
    topStrength: "Clear project descriptions with measurable outcomes",
    topWeakness: "Missing LinkedIn and portfolio links",
    skillScore: 74, grammarScore: 88, formatScore: 80, keywordScore: 65,
    experienceScore: 70, educationScore: 90, contactScore: 60, verbDiversityScore: 72,
    jdMatchScore: null,
    hasContact: true, hasExperience: true, hasEducation: true, hasSkills: true,
    hasSummary: false, hasProjects: true, hasCertifications: false,
    matchedSkills: ["JavaScript", "React", "Node.js", "SQL", "Git"],
    missingSkills: ["Docker", "AWS", "TypeScript"],
    topKeywords: ["developed", "built", "managed", "react", "api"],
    keywordFrequency: { developed: 4, built: 3, managed: 2, react: 5, api: 3 },
    missingKeywords: ["agile", "ci/cd", "microservices"],
    suggestions: [
        "Add more quantified achievements to strengthen impact",
        "Include a professional summary section at the top",
        "Add a certifications section if you have relevant credentials",
    ],
    grammarIssueCount: 2,
    grammarIssues: [
        { original: "Responsible for managing", suggestion: "Managed", message: "Use active voice" },
        { original: "Was involved in", suggestion: "Led / Contributed to", message: "Weak phrasing detected" },
    ],
    actionVerbsFound: ["built", "designed", "led", "optimized", "deployed"],
    overusedVerbs: ["managed"],
    verbSuggestions: ["spearheaded", "orchestrated", "streamlined"],
    weakPhrases: [
        { phrase: "responsible for", suggestion: "owned / led" },
        { phrase: "helped with", suggestion: "contributed to / co-developed" },
    ],
    criticalWeakCount: 1, minorWeakCount: 2,
    toneAssessment: "Professional", tenseAnalysis: "Mixed",
    avgSentenceLength: 14, bulletCount: 18, sentenceCount: 38,
    achievementCount: 4,
    unquantifiedBullets: ["Led team meetings", "Wrote documentation"],
    hasPercentages: true, hasMonetaryValues: false, hasTeamSizes: true,
    quantificationTips: [
        "Add revenue impact to your e-commerce project bullet",
        "Quantify the team size you managed",
        "Include user counts for apps you built",
    ],
    rewriteSuggestions: [
        "→ 'Responsible for API development' → 'Architected and shipped 12 REST APIs reducing latency by 30%'",
        "→ 'Helped with front-end tasks' → 'Co-developed React dashboard adopted by 200+ internal users'",
    ],
    jobCount: 2, seniorityLevel: "Mid-level", hasCurrentRole: true,
    inferredRole: "Software Engineer", industry: "Technology",
    dateRanges: ["Jan 2022 – Present", "Jun 2020 – Dec 2021"],
    highestDegree: "B.Sc. Computer Science", institution: "Tribhuvan University",
    graduationYear: 2020, hasGpa: false, hasHonours: false,
    email: "candidate@email.com", phone: "+977-98XXXXXXXX",
    linkedIn: null, gitHub: "github.com/candidate", portfolio: null,
    scoringFormula: "0.4×TF-IDF + 0.35×Pattern + 0.25×Semantic",
    redFlags: [],
    warnings: ["No LinkedIn profile found", "Summary section missing"],
    aiProvider: "Demo (API unavailable)",
    extractedTextPreview: "John Doe | Software Engineer | john@email.com...",
};

/* ── Sub-components ── */
function ScoreRing({ score, size = 100 }) {
    const r = 44;
    const circ = 2 * Math.PI * r;
    const dash = (Math.min(score, 100) / 100) * circ;
    const color = scoreColor(score);
    return (
        <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={size} height={size} style={{ transform: "rotate(-90deg)", position: "absolute" }}>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="9" />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="9"
                        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                        style={{ filter: `drop-shadow(0 0 7px ${color})`, transition: "stroke-dasharray 1.4s cubic-bezier(.4,0,.2,1)" }} />
            </svg>
            <div style={{ textAlign: "center", zIndex: 1 }}>
                <div style={{ fontSize: size * 0.22, fontWeight: 800, color, lineHeight: 1 }}>{fmt(score)}</div>
                <div style={{ fontSize: size * 0.11, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>/100</div>
            </div>
        </div>
    );
}

function MiniBar({ value, color }) {
    return (
        <div style={{ height: 5, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", marginTop: 6 }}>
            <div style={{ height: "100%", width: `${Math.min(value, 100)}%`, background: color, borderRadius: 99, boxShadow: `0 0 5px ${color}88`, transition: "width 1s cubic-bezier(.4,0,.2,1)" }} />
        </div>
    );
}

function Section({ title, children }) {
    return (
        <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", color: "rgba(255,255,255,0.3)", textTransform: "uppercase", marginBottom: 12 }}>{title}</div>
            {children}
        </div>
    );
}

function Card({ children, style }) {
    return (
        <div style={{ background: "#13161d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "16px 18px", ...style }}>
            {children}
        </div>
    );
}

function Tag({ text, color = "#6c63ff" }) {
    return (
        <span style={{
            display: "inline-flex", alignItems: "center",
            background: `${color}18`, border: `1px solid ${color}44`,
            color, borderRadius: 99, fontSize: 11, fontWeight: 600, padding: "3px 10px",
        }}>{text}</span>
    );
}

function PillList({ items = [], color = "#6c63ff", emptyMsg = "None detected" }) {
    if (!items?.length) return <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>{emptyMsg}</span>;
    return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {items.map((t, i) => <Tag key={i} text={t} color={color} />)}
        </div>
    );
}

function DimRow({ label, score }) {
    const color = scoreColor(score);
    return (
        <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, color: "rgba(255,255,255,0.75)" }}>{label}</span>
                <span style={{ fontSize: 12.5, fontWeight: 700, color }}>{fmt(score)}%</span>
            </div>
            <MiniBar value={score} color={color} />
        </div>
    );
}

/* ── LOADER ── */
function AnalysisLoader({ stageIdx, progress }) {
    return (
        <div style={{ minHeight: "100vh", background: "#0d0f14", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif" }}>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(108,99,255,.4)}50%{box-shadow:0 0 0 8px rgba(108,99,255,0)}}`}</style>
            <div style={{ width: 420, padding: 36 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 32 }}>
                    <div style={{ width: 44, height: 44, borderRadius: "50%", border: "3px solid transparent", borderTopColor: "#6c63ff", borderRightColor: "#34d399", animation: "spin 1s linear infinite" }} />
                    <div>
                        <div style={{ fontSize: 17, fontWeight: 700, color: "#e8eaf0" }}>Analyzing your resume</div>
                        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>
                            {stageIdx >= 0 && stageIdx < STAGES.length ? STAGES[stageIdx].label : "Preparing..."}
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 28 }}>
                    {STAGES.map((s, i) => {
                        const done = i < stageIdx, active = i === stageIdx;
                        return (
                            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                <div style={{
                                    width: 34, height: 34, borderRadius: "50%",
                                    border: `1.5px solid ${done ? "#34d399" : active ? "#6c63ff" : "rgba(255,255,255,0.1)"}`,
                                    background: done ? "rgba(52,211,153,0.12)" : active ? "rgba(108,99,255,0.14)" : "transparent",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: 14, flexShrink: 0,
                                    animation: active ? "pulse 1.2s infinite" : "none",
                                    transition: "all 0.3s", opacity: !done && !active ? 0.3 : 1,
                                }}>{done ? "✓" : s.icon}</div>
                                <div style={{ opacity: !done && !active ? 0.35 : 1, transition: "opacity 0.3s" }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, color: done ? "#34d399" : active ? "#e8eaf0" : "#7a7f8e" }}>{s.label}</div>
                                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>{s.note}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div style={{ marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>Progress</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#6c63ff" }}>{progress}%</span>
                </div>
                <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg,#6c63ff,#34d399)", borderRadius: 99, transition: "width 0.6s cubic-bezier(.4,0,.2,1)" }} />
                </div>
            </div>
        </div>
    );
}

/* ── CONTEXT INPUT PANEL (shown before analysis runs) ── */
function ContextInputPanel({ jobDescription, setJobDescription, targetRole, setTargetRole, onAnalyze, fileName }) {
    const inputBase = {
        width: "100%", padding: "10px 14px",
        background: "#13161d", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 10, color: "#e8eaf0", fontSize: 13,
        outline: "none", fontFamily: "'DM Sans', sans-serif",
        transition: "border-color .15s",
    };

    return (
        <div style={{ minHeight: "100vh", background: "#0d0f14", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif", padding: 24 }}>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        .ctx-input:focus { border-color: rgba(108,99,255,0.5) !important; }
        .ctx-btn:hover { opacity: .88; transform: translateY(-1px); }
        .ctx-skip:hover { background: rgba(255,255,255,0.08) !important; }
      `}</style>

            <div style={{ width: "100%", maxWidth: 580 }}>
                {/* Header */}
                <div style={{ textAlign: "center", marginBottom: 32 }}>
                    <div style={{ fontSize: 32, marginBottom: 12 }}>🎯</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: "#e8eaf0", marginBottom: 8 }}>Target your analysis</div>
                    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", lineHeight: 1.6 }}>
                        Add context for a more precise ATS score and skill match.<br />
                        Both fields are optional — skip to run a general analysis.
                    </div>
                </div>

                {/* File badge */}
                {fileName && (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.2)", borderRadius: 10, padding: "10px 14px", marginBottom: 24 }}>
                        <span style={{ fontSize: 18 }}>📄</span>
                        <div style={{ flex: 1, overflow: "hidden" }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "#a09fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{fileName}</div>
                            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 1 }}>Ready to analyse</div>
                        </div>
                        <span style={{ fontSize: 11, background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.25)", color: "#34d399", borderRadius: 99, padding: "3px 9px", fontWeight: 600 }}>✓ Loaded</span>
                    </div>
                )}

                <Card style={{ marginBottom: 16 }}>
                    {/* Target Role */}
                    <div style={{ marginBottom: 18 }}>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.4)", letterSpacing: ".08em", display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <span>TARGET ROLE</span>
                            <span style={{ color: "rgba(255,255,255,0.2)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>optional</span>
                        </label>
                        <input
                            className="ctx-input"
                            type="text"
                            placeholder="e.g. Senior Data Analyst, Registered Nurse, Civil Engineer"
                            value={targetRole}
                            onChange={(e) => setTargetRole(e.target.value)}
                            style={inputBase}
                        />
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", marginTop: 5 }}>
                            Used when you don't have a full JD — we'll benchmark against standard role expectations
                        </div>
                    </div>

                    {/* Divider */}
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                        <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.07)" }} />
                        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", fontWeight: 600 }}>OR</span>
                        <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.07)" }} />
                    </div>

                    {/* Job Description */}
                    <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.4)", letterSpacing: ".08em", display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <span>JOB DESCRIPTION</span>
                            <span style={{ color: "rgba(255,255,255,0.2)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>optional · recommended for precise matching</span>
                        </label>
                        <textarea
                            className="ctx-input"
                            placeholder="Paste the full job description here for accurate skill gap analysis and a precise JD match score..."
                            value={jobDescription}
                            onChange={(e) => setJobDescription(e.target.value)}
                            rows={6}
                            style={{ ...inputBase, resize: "vertical", lineHeight: 1.6 }}
                        />
                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 5 }}>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>
                Unlocks: JD Match Score, precise skill gaps, role-specific keywords
              </span>
                            {jobDescription.length > 0 && (
                                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>{jobDescription.length} chars</span>
                            )}
                        </div>
                    </div>
                </Card>

                {/* Priority note when both filled */}
                {jobDescription.trim() && targetRole.trim() && (
                    <div style={{ fontSize: 12, color: "#facc15", background: "rgba(250,204,21,0.08)", border: "1px solid rgba(250,204,21,0.2)", borderRadius: 9, padding: "9px 14px", marginBottom: 16, display: "flex", gap: 8, alignItems: "center" }}>
                        <span>⚡</span>
                        <span>Both provided — Job Description takes priority for skill matching & scoring</span>
                    </div>
                )}

                {/* Mode indicator */}
                <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
                    {[
                        { active: !!jobDescription.trim(), label: "JD Match", icon: "🎯", color: "#34d399" },
                        { active: !!targetRole.trim() && !jobDescription.trim(), label: "Role Match", icon: "👤", color: "#6c63ff" },
                        { active: !jobDescription.trim() && !targetRole.trim(), label: "General", icon: "📋", color: "#7a7f8e" },
                    ].map((m) => (
                        <div key={m.label} style={{
                            flex: 1, textAlign: "center", padding: "8px 10px",
                            background: m.active ? `${m.color}12` : "rgba(255,255,255,0.03)",
                            border: `1px solid ${m.active ? m.color + "35" : "rgba(255,255,255,0.07)"}`,
                            borderRadius: 9, transition: "all .2s",
                        }}>
                            <div style={{ fontSize: 14, marginBottom: 3 }}>{m.icon}</div>
                            <div style={{ fontSize: 11, fontWeight: m.active ? 700 : 400, color: m.active ? m.color : "rgba(255,255,255,0.3)" }}>{m.label}</div>
                            {m.active && <div style={{ width: 4, height: 4, borderRadius: "50%", background: m.color, margin: "4px auto 0" }} />}
                        </div>
                    ))}
                </div>

                {/* Buttons */}
                <div style={{ display: "flex", gap: 10 }}>
                    <button
                        className="ctx-btn"
                        onClick={onAnalyze}
                        style={{
                            flex: 1, padding: "13px 20px",
                            background: "linear-gradient(135deg, #6c63ff, #34d399)",
                            border: "none", borderRadius: 11, color: "#fff",
                            fontSize: 14, fontWeight: 700, cursor: "pointer",
                            transition: "all .15s", fontFamily: "'DM Sans', sans-serif",
                        }}
                    >
                        {jobDescription.trim() ? "Analyze with JD Match 🎯" : targetRole.trim() ? "Analyze for Role 👤" : "Run General Analysis 📋"}
                    </button>
                </div>

                <div style={{ textAlign: "center", marginTop: 14, fontSize: 11, color: "rgba(255,255,255,0.2)" }}>
                    You can re-analyze with different context after seeing results
                </div>
            </div>
        </div>
    );
}

/* ── MAIN ResumeAnalysis COMPONENT ── */
export default function ResumeAnalysis({ file, onBack }) {
    const [stageIdx, setStageIdx] = useState(0);
    const [progress, setProgress] = useState(0);
    const [loading, setLoading] = useState(false);
    const [showContextPanel, setShowContextPanel] = useState(true);
    const [data, setData] = useState(null);
    const [activeTab, setActiveTab] = useState("overview");

    // Context inputs
    const [jobDescription, setJobDescription] = useState("");
    const [targetRole, setTargetRole] = useState("");

    const hasRun = useRef(false);

    const animateProgress = (target) => {
        return new Promise((resolve) => {
            const iv = setInterval(() => {
                setProgress((prev) => {
                    const next = Math.min(prev + 2, target);
                    if (next >= target) { clearInterval(iv); resolve(); }
                    return next;
                });
            }, 20);
        });
    };

    const runAnalysis = async () => {
        setShowContextPanel(false);
        setLoading(true);
        setData(null);
        setProgress(0);
        hasRun.current = true;

        for (let i = 0; i < STAGES.length; i++) {
            setStageIdx(i);
            await animateProgress(STAGE_PCTS[i]);
            await new Promise((r) => setTimeout(r, STAGE_DELAYS[i]));
        }

        try {
            const formData = new FormData();
            formData.append("file", file);
            if (jobDescription?.trim()) formData.append("jobDescription", jobDescription.trim());
            if (targetRole?.trim())    formData.append("targetRole", targetRole.trim());

            const res = await authFetch("http://localhost:8080/api/job-sathi/analysis", {
                method: "POST",
                body: formData,
            });

            if (!res.ok) throw new Error(`Server error ${res.status}`);

            const json = await res.json();
            await animateProgress(100);
            await new Promise((r) => setTimeout(r, 300));
            setData(json);
        } catch (e) {
            console.warn("API failed — showing dummy data. Reason:", e.message);
            await animateProgress(100);
            await new Promise((r) => setTimeout(r, 300));
            setData(DUMMY_DATA);
        } finally {
            setLoading(false);
        }
    };

    const handleReanalyze = () => {
        hasRun.current = false;
        setData(null);
        setShowContextPanel(true);
    };

    // Show context input panel first
    if (showContextPanel) {
        return (
            <ContextInputPanel
                jobDescription={jobDescription}
                setJobDescription={setJobDescription}
                targetRole={targetRole}
                setTargetRole={setTargetRole}
                onAnalyze={runAnalysis}
                fileName={file?.name}
            />
        );
    }

    if (loading) return <AnalysisLoader stageIdx={stageIdx} progress={progress} />;
    if (!data) return null;

    const d = data;
    const overallColor = scoreColor(d.overallScore);
    const TABS = ["overview", "keywords", "writing", "experience", "contact"];

    return (
        <div style={{ minHeight: "100vh", background: "#0d0f14", fontFamily: "'DM Sans', sans-serif", color: "#e8eaf0" }}>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        .ra-tab { padding: 7px 16px; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; transition: all .15s; border: 1px solid transparent; }
        .ra-tab:hover { background: rgba(255,255,255,0.05); }
        .ra-tab.active { background: rgba(108,99,255,0.18); border-color: rgba(108,99,255,0.35); color: #a09fff; }
        .ra-back:hover { background: rgba(255,255,255,0.08) !important; }
        .ra-retry:hover { opacity: .82; }
      `}</style>

            {/* Nav */}
            <nav style={{ padding: "14px 32px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", position: "sticky", top: 0, background: "rgba(13,15,20,0.95)", backdropFilter: "blur(12px)", zIndex: 100 }}>
                <button className="ra-back" onClick={onBack} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 9, padding: "6px 14px", color: "rgba(255,255,255,0.7)", fontSize: 13, cursor: "pointer", transition: "all .15s" }}>← Back</button>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#e8eaf0" }}>📄 Resume Analysis</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>{d.fileType || "PDF"} · {d.wordCount || 0} words</div>

                {/* Context badges in nav */}
                {jobDescription.trim() && (
                    <div style={{ fontSize: 11, background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.25)", color: "#34d399", borderRadius: 7, padding: "4px 10px" }}>
                        🎯 JD Match Active
                    </div>
                )}
                {!jobDescription.trim() && targetRole.trim() && (
                    <div style={{ fontSize: 11, background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.25)", color: "#a09fff", borderRadius: 7, padding: "4px 10px" }}>
                        👤 {targetRole}
                    </div>
                )}
                {d.aiProvider === "Demo (API unavailable)" && (
                    <div style={{ fontSize: 11, background: "rgba(251,146,60,0.12)", border: "1px solid rgba(251,146,60,0.3)", color: "#fb923c", borderRadius: 7, padding: "4px 10px" }}>
                        ⚠ Demo data
                    </div>
                )}

                <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                    <div style={{ background: `${overallColor}18`, border: `1px solid ${overallColor}44`, color: overallColor, borderRadius: 8, padding: "5px 12px", fontSize: 12, fontWeight: 700 }}>{d.grade || "B"}</div>
                    <button className="ra-retry" onClick={handleReanalyze} style={{ background: "#6c63ff", border: "none", borderRadius: 9, padding: "6px 14px", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "opacity .15s" }}>↺ Re-analyze</button>
                </div>
            </nav>

            <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 24px" }}>

                {/* Hero score row */}
                <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto auto", gap: 20, alignItems: "center", marginBottom: 28 }}>
                    <ScoreRing score={d.overallScore} size={110} />
                    <div>
                        <div style={{ fontSize: 22, fontWeight: 800, color: "#e8eaf0", marginBottom: 4 }}>{d.verdict || "Good Resume"}</div>
                        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", lineHeight: 1.6, maxWidth: 420 }}>{d.feedback || "Your resume is well-structured."}</div>
                    </div>
                    {[
                        { label: "ATS Score", val: `${pct(d.tfidfScore)}%` },
                        { label: "Readability", val: d.readabilityLevel || "Good" },
                        { label: "Experience", val: `${d.yearsExperience || 0}y` },
                    ].map((s) => (
                        <Card key={s.label} style={{ textAlign: "center", padding: "12px 20px" }}>
                            <div style={{ fontSize: 20, fontWeight: 800, color: "#e8eaf0" }}>{s.val}</div>
                            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{s.label}</div>
                        </Card>
                    ))}
                </div>

                {/* JD Match Score banner — only shown when jdMatchScore is present */}
                {d.jdMatchScore != null && (
                    <div style={{ display: "flex", alignItems: "center", gap: 16, background: "rgba(52,211,153,0.07)", border: "1px solid rgba(52,211,153,0.2)", borderRadius: 12, padding: "14px 20px", marginBottom: 24 }}>
                        <div style={{ fontSize: 28, fontWeight: 800, color: scoreColor(d.jdMatchScore), lineHeight: 1 }}>{d.jdMatchScore}%</div>
                        <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#e8eaf0", marginBottom: 2 }}>
                                {jobDescription.trim() ? "JD Match Score" : `Role Fit Score · ${targetRole}`}
                            </div>
                            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                                {jobDescription.trim()
                                    ? "How well your resume matches the provided job description"
                                    : `How well your resume aligns with typical ${targetRole} expectations`}
                            </div>
                        </div>
                        <div style={{ marginLeft: "auto" }}>
                            <MiniBar value={d.jdMatchScore} color={scoreColor(d.jdMatchScore)} />
                        </div>
                    </div>
                )}

                {/* Tabs */}
                <div style={{ display: "flex", gap: 6, marginBottom: 24, borderBottom: "1px solid rgba(255,255,255,0.07)", paddingBottom: 12 }}>
                    {TABS.map((t) => (
                        <button key={t} className={`ra-tab ${activeTab === t ? "active" : ""}`}
                                style={{ color: activeTab === t ? "#a09fff" : "rgba(255,255,255,0.5)", background: "none" }}
                                onClick={() => setActiveTab(t)}>
                            {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                    ))}
                </div>

                {/* ── OVERVIEW TAB ── */}
                {activeTab === "overview" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                        <Card>
                            <Section title="Score Breakdown">
                                {[
                                    ["Skill Match", d.skillScore],
                                    ["Grammar", d.grammarScore],
                                    ["Format", d.formatScore],
                                    ["Keywords", d.keywordScore],
                                    ["Experience", d.experienceScore],
                                    ["Education", d.educationScore],
                                    ["Contact Info", d.contactScore],
                                    ["Verb Diversity", d.verbDiversityScore],
                                ].map(([label, score]) => <DimRow key={label} label={label} score={score} />)}
                            </Section>
                        </Card>

                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            {d.executiveSummary && (
                                <Card>
                                    <Section title="AI Executive Summary">
                                        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", lineHeight: 1.7, margin: 0 }}>{d.executiveSummary}</p>
                                    </Section>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
                                        {d.topStrength && (
                                            <div style={{ background: "rgba(52,211,153,0.08)", border: "1px solid rgba(52,211,153,0.2)", borderRadius: 10, padding: "10px 13px" }}>
                                                <div style={{ fontSize: 10, fontWeight: 700, color: "#34d399", letterSpacing: ".08em", marginBottom: 4 }}>TOP STRENGTH</div>
                                                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)" }}>{d.topStrength}</div>
                                            </div>
                                        )}
                                        {d.topWeakness && (
                                            <div style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: 10, padding: "10px 13px" }}>
                                                <div style={{ fontSize: 10, fontWeight: 700, color: "#f87171", letterSpacing: ".08em", marginBottom: 4 }}>TOP WEAKNESS</div>
                                                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)" }}>{d.topWeakness}</div>
                                            </div>
                                        )}
                                    </div>
                                </Card>
                            )}

                            <Card>
                                <Section title="Sections Detected">
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                                        {[
                                            ["Contact", d.hasContact], ["Experience", d.hasExperience],
                                            ["Education", d.hasEducation], ["Skills", d.hasSkills],
                                            ["Summary", d.hasSummary], ["Projects", d.hasProjects],
                                            ["Certifications", d.hasCertifications],
                                        ].map(([label, present]) => (
                                            <div key={label} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5 }}>
                                                <span style={{ color: present ? "#34d399" : "#f87171", fontSize: 13 }}>{present ? "✓" : "✗"}</span>
                                                <span style={{ color: present ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.35)" }}>{label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </Section>
                            </Card>

                            {(d.redFlags?.length > 0 || d.warnings?.length > 0) && (
                                <Card>
                                    {d.redFlags?.length > 0 && (
                                        <Section title="🚨 Red Flags">
                                            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                                {d.redFlags.map((f, i) => (
                                                    <div key={i} style={{ fontSize: 12.5, color: "#f87171", display: "flex", gap: 7 }}><span>•</span><span>{f}</span></div>
                                                ))}
                                            </div>
                                        </Section>
                                    )}
                                    {d.warnings?.length > 0 && (
                                        <Section title="⚠ Warnings">
                                            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                                {d.warnings.map((w, i) => (
                                                    <div key={i} style={{ fontSize: 12.5, color: "#fb923c", display: "flex", gap: 7 }}><span>•</span><span>{w}</span></div>
                                                ))}
                                            </div>
                                        </Section>
                                    )}
                                </Card>
                            )}
                        </div>
                    </div>
                )}

                {/* ── KEYWORDS TAB ── */}
                {activeTab === "keywords" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                        <Card>
                            <Section title={jobDescription.trim() ? "Matched Skills (vs JD)" : targetRole.trim() ? `Matched Skills (vs ${targetRole})` : "Matched Skills"}>
                                <PillList items={d.matchedSkills} color="#34d399" />
                            </Section>
                            <Section title={jobDescription.trim() ? "Missing Skills (from JD)" : targetRole.trim() ? `Missing Skills (for ${targetRole})` : "Missing Skills"}>
                                <PillList items={d.missingSkills} color="#f87171" emptyMsg="No missing skills detected" />
                            </Section>
                        </Card>

                        <Card>
                            <Section title="Top Keywords Found">
                                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                    {(d.topKeywords || []).slice(0, 10).map((kw, i) => {
                                        const freq = d.keywordFrequency?.[kw] || 1;
                                        const maxFreq = Math.max(...Object.values(d.keywordFrequency || { _: 1 }));
                                        return (
                                            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", minWidth: 110 }}>{kw}</span>
                                                <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 99 }}>
                                                    <div style={{ height: "100%", width: `${(freq / maxFreq) * 100}%`, background: "#6c63ff", borderRadius: 99 }} />
                                                </div>
                                                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", minWidth: 20, textAlign: "right" }}>{freq}×</span>
                                            </div>
                                        );
                                    })}
                                    {(!d.topKeywords || d.topKeywords.length === 0) && (
                                        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>No keyword data</span>
                                    )}
                                </div>
                            </Section>
                            <Section title="Missing Keywords">
                                <PillList items={d.missingKeywords} color="#fb923c" emptyMsg="No missing keywords" />
                            </Section>
                        </Card>

                        <Card style={{ gridColumn: "span 2" }}>
                            <Section title="Suggestions">
                                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                    {(d.suggestions || []).map((s, i) => (
                                        <div key={i} style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", display: "flex", gap: 8 }}>
                                            <span style={{ color: "#6c63ff" }}>→</span><span>{s}</span>
                                        </div>
                                    ))}
                                    {(!d.suggestions || d.suggestions.length === 0) && (
                                        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>No suggestions</span>
                                    )}
                                </div>
                            </Section>
                        </Card>
                    </div>
                )}

                {/* ── WRITING TAB ── */}
                {activeTab === "writing" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                        <Card>
                            <Section title="Grammar Issues">
                                {d.grammarIssueCount > 0 ? (
                                    <>
                                        <div style={{ fontSize: 24, fontWeight: 800, color: d.grammarIssueCount > 5 ? "#f87171" : "#facc15", marginBottom: 12 }}>{d.grammarIssueCount} issues</div>
                                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                            {(d.grammarIssues || []).slice(0, 6).map((g, i) => (
                                                <div key={i} style={{
                                                    background: "rgba(248,113,113,0.07)",
                                                    border: "1px solid rgba(248,113,113,0.15)",
                                                    borderRadius: 9,
                                                    padding: "9px 12px"
                                                }}>
                                                    <div style={{fontSize: 12, color: "#f87171", marginBottom: 3}}>
                                                        "{typeof g === "string" ? g : (g.original || g.text || g.errorText || g.message)}"
                                                    </div>
                                                    {g.suggestion && <div
                                                        style={{fontSize: 11, color: "#34d399"}}>→ {g.suggestion}</div>}
                                                    {g.message && <div style={{
                                                        fontSize: 11,
                                                        color: "rgba(255,255,255,0.4)",
                                                        marginTop: 2
                                                    }}>{g.message}</div>}
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div style={{ fontSize: 13, color: "#34d399" }}>✓ No grammar issues found</div>
                                )}
                            </Section>
                        </Card>

                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <Card>
                                <Section title="Action Verbs">
                                    <div style={{ marginBottom: 12 }}>
                                        <PillList items={(d.actionVerbsFound || []).slice(0, 12)} color="#6c63ff" />
                                    </div>
                                    {d.overusedVerbs?.length > 0 && (
                                        <>
                                            <div style={{ fontSize: 11, fontWeight: 700, color: "#fb923c", letterSpacing: ".08em", marginBottom: 8 }}>OVERUSED</div>
                                            <PillList items={d.overusedVerbs} color="#fb923c" />
                                        </>
                                    )}
                                    {d.verbSuggestions?.length > 0 && (
                                        <div style={{ marginTop: 10 }}>
                                            <div style={{ fontSize: 11, fontWeight: 700, color: "#34d399", letterSpacing: ".08em", marginBottom: 8 }}>SUGGESTIONS</div>
                                            <PillList items={d.verbSuggestions} color="#34d399" />
                                        </div>
                                    )}
                                </Section>
                            </Card>

                            <Card>
                                <Section title="Weak Phrases">
                                    {d.weakPhrases?.length > 0 ? (
                                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                            {d.weakPhrases.slice(0, 5).map((wp, i) => (
                                                <div key={i} style={{ background: "rgba(251,146,60,0.07)", border: "1px solid rgba(251,146,60,0.15)", borderRadius: 8, padding: "8px 11px" }}>
                                                    <div style={{ fontSize: 12, color: "#fb923c" }}>"{wp.phrase || wp}"</div>
                                                    {wp.suggestion && <div style={{ fontSize: 11, color: "#34d399", marginTop: 2 }}>→ {wp.suggestion}</div>}
                                                </div>
                                            ))}
                                            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 4 }}>{d.criticalWeakCount} critical · {d.minorWeakCount} minor</div>
                                        </div>
                                    ) : (
                                        <div style={{ fontSize: 13, color: "#34d399" }}>✓ No weak phrases detected</div>
                                    )}
                                </Section>
                            </Card>
                        </div>

                        <Card>
                            <Section title="Readability">
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                    {[
                                        { label: "Score", val: fmt(d.readabilityScore) },
                                        { label: "Level", val: d.readabilityLevel || "—" },
                                        { label: "Tone", val: d.toneAssessment || "—" },
                                        { label: "Tense", val: d.tenseAnalysis || "—" },
                                        { label: "Avg Sentence", val: d.avgSentenceLength ? `${Math.round(d.avgSentenceLength)} words` : "—" },
                                        { label: "Bullets", val: d.bulletCount || 0 },
                                    ].map((s) => (
                                        <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 9, padding: "10px 12px" }}>
                                            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 3 }}>{s.label}</div>
                                            <div style={{ fontSize: 14, fontWeight: 700, color: "#e8eaf0" }}>{s.val}</div>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                        </Card>

                        <Card>
                            <Section title="Quantified Achievements">
                                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                                    {[
                                        { label: "Found", val: d.achievementCount || 0, color: "#34d399" },
                                        { label: "Unquantified", val: d.unquantifiedBullets?.length || 0, color: "#f87171" },
                                    ].map((s) => (
                                        <div key={s.label} style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 9, padding: "10px 12px", textAlign: "center" }}>
                                            <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</div>
                                            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{s.label}</div>
                                        </div>
                                    ))}
                                </div>
                                <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                                    {[
                                        { label: "% values", val: d.hasPercentages },
                                        { label: "$ values", val: d.hasMonetaryValues },
                                        { label: "Team sizes", val: d.hasTeamSizes },
                                    ].map((s) => (
                                        <div key={s.label} style={{ fontSize: 12, color: s.val ? "#34d399" : "rgba(255,255,255,0.3)" }}>
                                            {s.val ? "✓" : "✗"} {s.label}
                                        </div>
                                    ))}
                                </div>
                                {d.quantificationTips?.length > 0 && (
                                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                        {d.quantificationTips.slice(0, 3).map((tip, i) => (
                                            <div key={i} style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", display: "flex", gap: 7 }}>
                                                <span style={{ color: "#facc15" }}>💡</span><span>{tip}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </Section>
                        </Card>

                        {d.rewriteSuggestions?.length > 0 && (
                            <Card style={{ gridColumn: "span 2" }}>
                                <Section title="AI Rewrite Suggestions">
                                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                        {d.rewriteSuggestions.map((s, i) => (
                                            <div key={i} style={{ background: "rgba(108,99,255,0.08)", border: "1px solid rgba(108,99,255,0.18)", borderRadius: 9, padding: "10px 14px", fontSize: 13, color: "rgba(255,255,255,0.75)", lineHeight: 1.6 }}>{s}</div>
                                        ))}
                                    </div>
                                </Section>
                            </Card>
                        )}
                    </div>
                )}

                {/* ── EXPERIENCE TAB ── */}
                {activeTab === "experience" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                        <Card>
                            <Section title="Experience Summary">
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                                    {[
                                        { label: "Years Experience", val: `${d.yearsExperience || 0}y` },
                                        { label: "Job Count", val: d.jobCount || 0 },
                                        { label: "Seniority", val: d.seniorityLevel || "—" },
                                        { label: "Current Role", val: d.hasCurrentRole ? "Yes" : "No" },
                                        { label: "Inferred Role", val: d.inferredRole || "—" },
                                        { label: "Industry", val: d.industry || "—" },
                                    ].map((s) => (
                                        <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 9, padding: "10px 12px" }}>
                                            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 3 }}>{s.label}</div>
                                            <div style={{ fontSize: 14, fontWeight: 700, color: "#e8eaf0" }}>{s.val}</div>
                                        </div>
                                    ))}
                                </div>
                                <Section title="Date Ranges">
                                    {(d.dateRanges || []).length > 0 ? (
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                            {d.dateRanges.map((dr, i) => <Tag key={i} text={dr} color="#6c63ff" />)}
                                        </div>
                                    ) : <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>No date ranges extracted</span>}
                                </Section>
                            </Section>
                        </Card>

                        <Card>
                            <Section title="Education">
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                                    {[
                                        { label: "Degree", val: d.highestDegree || "—" },
                                        { label: "Institution", val: d.institution || "—" },
                                        { label: "Grad Year", val: d.graduationYear || "—" },
                                        { label: "GPA Listed", val: d.hasGpa ? "Yes" : "No" },
                                        { label: "Honors", val: d.hasHonours ? "Yes" : "No" },
                                    ].map((s) => (
                                        <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 9, padding: "10px 12px" }}>
                                            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 3 }}>{s.label}</div>
                                            <div style={{ fontSize: 13, fontWeight: 700, color: "#e8eaf0" }}>{s.val}</div>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                            <Section title="Document Stats">
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                                    {[
                                        { label: "Words", val: d.wordCount || 0 },
                                        { label: "Sentences", val: d.sentenceCount || 0 },
                                        { label: "Bullets", val: d.bulletCount || 0 },
                                    ].map((s) => (
                                        <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 9, padding: "10px 12px", textAlign: "center" }}>
                                            <div style={{ fontSize: 20, fontWeight: 800, color: "#e8eaf0" }}>{s.val}</div>
                                            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{s.label}</div>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                        </Card>
                    </div>
                )}

                {/* ── CONTACT TAB ── */}
                {activeTab === "contact" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                        <Card>
                            <Section title="Contact Info Extracted">
                                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                    {[
                                        { label: "Email", val: d.email, icon: "✉" },
                                        { label: "Phone", val: d.phone, icon: "📞" },
                                        { label: "LinkedIn", val: d.linkedIn, icon: "💼" },
                                        { label: "GitHub", val: d.gitHub, icon: "🐙" },
                                        { label: "Portfolio", val: d.portfolio, icon: "🌐" },
                                    ].map((row) => (
                                        <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 9 }}>
                                            <span style={{ fontSize: 14, flexShrink: 0 }}>{row.icon}</span>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 1 }}>{row.label}</div>
                                                <div style={{ fontSize: 13, color: row.val ? "#e8eaf0" : "rgba(255,255,255,0.25)" }}>{row.val || "Not found"}</div>
                                            </div>
                                            {row.val ? <span style={{ color: "#34d399", fontSize: 13 }}>✓</span> : <span style={{ color: "#f87171", fontSize: 13 }}>✗</span>}
                                        </div>
                                    ))}
                                </div>
                            </Section>
                        </Card>

                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <Card>
                                <Section title="Algorithm Scores">
                                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                        {[
                                            { label: "TF-IDF Score", val: `${pct(d.tfidfScore)}%` },
                                            { label: "Pattern Score", val: `${pct(d.patternScore)}%` },
                                            { label: "Semantic Score", val: d.semanticScore != null ? `${pct(d.semanticScore)}%` : "N/A" },
                                        ].map((s) => (
                                            <div key={s.label} style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 9 }}>
                                                <span style={{ fontSize: 12.5, color: "rgba(255,255,255,0.6)" }}>{s.label}</span>
                                                <span style={{ fontSize: 13, fontWeight: 700, color: "#a09fff" }}>{s.val}</span>
                                            </div>
                                        ))}
                                        {d.scoringFormula && (
                                            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 4, padding: "0 4px" }}>Formula: {d.scoringFormula}</div>
                                        )}
                                    </div>
                                </Section>
                            </Card>

                            {/* Context used for this analysis */}
                            <Card>
                                <Section title="Analysis Context">
                                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 9 }}>
                                            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Mode</span>
                                            <span style={{ fontSize: 12, fontWeight: 700, color: "#a09fff" }}>
                        {jobDescription.trim() ? "JD Match" : targetRole.trim() ? "Role Match" : "General"}
                      </span>
                                        </div>
                                        {targetRole.trim() && (
                                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 9 }}>
                                                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>Target Role</span>
                                                <span style={{ fontSize: 12, fontWeight: 700, color: "#e8eaf0" }}>{targetRole}</span>
                                            </div>
                                        )}
                                        {jobDescription.trim() && (
                                            <div style={{ padding: "8px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 9 }}>
                                                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginBottom: 6 }}>Job Description</div>
                                                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", fontFamily: "monospace", lineHeight: 1.5, maxHeight: 80, overflow: "hidden" }}>
                                                    {jobDescription.slice(0, 200)}{jobDescription.length > 200 ? "..." : ""}
                                                </div>
                                            </div>
                                        )}
                                        <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 9 }}>
                                            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>AI Provider</span>
                                            <span style={{ fontSize: 12, fontWeight: 700, color: "#a09fff" }}>{d.aiProvider || "Claude"}</span>
                                        </div>
                                    </div>
                                </Section>
                            </Card>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}