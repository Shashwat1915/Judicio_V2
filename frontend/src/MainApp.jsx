import React, { useState, useEffect, useRef, createContext, useContext } from "react";
import { marked } from "marked";
import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  onAuthStateChanged, 
  signOut, 
  signInWithCustomToken, 
  signInAnonymously 
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// --- FIREBASE SETUP ---
// Using global variables from the preview environment
const firebaseConfig = typeof window.__firebase_config !== 'undefined' 
  ? JSON.parse(window.__firebase_config) 
  : {}; 

// Prevent duplicate initialization in hot-reload environments
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

// Use localhost for dev, or your deployed URL
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// --- CSS STYLES ---
const styles = `
@import url('https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,400&family=Inter:wght@300;400;500;600&display=swap');

:root {
  --bg-app: #f1f5f9;       
  --bg-panel: #ffffff;     
  --bg-sidebar: #0f172a;   
  --text-primary: #1e293b; 
  --text-secondary: #64748b;
  --accent-gold: #c5a059;
  --accent-gold-light: #fdf6e7;
  --border-subtle: #e2e8f0;
  
  /* Input variables - High Contrast */
  --input-bg: #ffffff;     
  --input-text: #1e293b;
  --input-border: #cbd5e1;
  
  --font-serif: 'Merriweather', serif;
  --font-sans: 'Inter', sans-serif;
  --sidebar-width: 260px;
}

[data-theme="dark"] {
  --bg-app: #0f172a;       
  --bg-panel: #1e293b;     
  --bg-sidebar: #020617;   
  --text-primary: #f8fafc; 
  --text-secondary: #94a3b8; 
  --border-subtle: #334155;
  --accent-gold-light: rgba(197, 160, 89, 0.1);
  
  /* FORCE WHITE INPUTS IN DARK MODE for readability */
  --input-bg: #ffffff;     
  --input-text: #0f172a;   
  --input-border: #475569;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: var(--font-sans);
  background-color: var(--bg-app);
  color: var(--text-primary);
  overflow: hidden;
  transition: background-color 0.3s ease;
}

h1, h2, h3, h4 { font-family: var(--font-serif); font-weight: 700; margin: 0; }

.app-container { display: flex; height: 100vh; width: 100vw; }

.sidebar { width: var(--sidebar-width); background: var(--bg-sidebar); color: white; display: flex; flex-direction: column; border-right: 1px solid rgba(255,255,255,0.05); z-index: 10; }
.sidebar-header { height: 80px; display: flex; align-items: center; padding: 0 1.5rem; gap: 12px; background: rgba(255,255,255,0.03); }
.sidebar-title { font-size: 1.5rem; color: white; }
.sidebar-nav { padding: 1.5rem 1rem; flex: 1; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }

.nav-button { display: flex; align-items: center; gap: 12px; padding: 14px 16px; background: transparent; border: none; border-radius: 8px; color: #94a3b8; font-size: 1rem; cursor: pointer; transition: all 0.2s; text-align: left; }
.nav-button:hover { background: rgba(255,255,255,0.05); color: white; }
.nav-button.active { background: linear-gradient(90deg, rgba(197, 160, 89, 0.15) 0%, transparent 100%); color: var(--accent-gold); border-left: 3px solid var(--accent-gold); }
.nav-button.logout { color: #ef4444; }

.theme-toggle-container { margin-top: auto; padding: 1.5rem; border-top: 1px solid rgba(255,255,255,0.05); display: flex; flex-direction: column; gap: 1rem; }
.theme-toggle { display: flex; background: rgba(255, 255, 255, 0.1); border-radius: 30px; padding: 6px; width: fit-content; }
.toggle-button { background: transparent; border: none; color: rgba(255, 255, 255, 0.4); cursor: pointer; padding: 10px 14px; border-radius: 20px; display: flex; align-items: center; }
.toggle-button.active { background: var(--accent-gold); color: white; }

.main-content { flex: 1; overflow-y: auto; padding: 2.5rem; background-image: radial-gradient(circle at 5% 5%, rgba(197, 160, 89, 0.03) 0%, transparent 20%); }
.page-container { max-width: 1100px; margin: 0 auto; animation: fadeIn 0.5s ease-out; }
.page-header { margin-bottom: 2rem; border-bottom: 1px solid var(--border-subtle); padding-bottom: 1rem; }
.page-header h1 { font-size: 2.4rem; color: var(--text-primary); margin-bottom: 0.5rem; }

.card { background: var(--bg-panel); border-radius: 12px; padding: 2rem; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid var(--border-subtle); margin-bottom: 1.5rem; }

.legal-label { display: block; font-size: 0.75rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 0.8rem; margin-top: 1.5rem; }
.legal-input, .legal-select, .legal-textarea { width: 100%; padding: 14px 16px; border: 1px solid var(--input-border); border-radius: 8px; background-color: var(--input-bg) !important; color: var(--input-text) !important; font-size: 1rem; transition: all 0.2s; font-family: var(--font-sans); }
.legal-input:focus, .legal-select:focus, .legal-textarea:focus { outline: none; border-color: var(--accent-gold); box-shadow: 0 0 0 3px rgba(197, 160, 89, 0.15); }
.legal-textarea { min-height: 120px; resize: vertical; }

.action-button { background: var(--bg-sidebar); color: var(--accent-gold); border: none; padding: 14px 24px; border-radius: 8px; font-weight: 600; font-size: 1rem; cursor: pointer; width: 100%; margin-top: 2rem; transition: transform 0.2s; }
.action-button:hover { transform: translateY(-2px); filter: brightness(1.2); }
[data-theme="dark"] .action-button { background: var(--accent-gold); color: #0f172a; }

.upload-label { border: 2px dashed var(--border-subtle); border-radius: 12px; padding: 3rem; text-align: center; cursor: pointer; transition: all 0.3s; color: var(--text-secondary); display: flex; flex-direction: column; align-items: center; gap: 1rem; background: var(--bg-app); }
.upload-label:hover { border-color: var(--accent-gold); background: rgba(197, 160, 89, 0.05); color: var(--accent-gold); }

/* Chat & Bento */
.bento-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; }
.bento-card { background: var(--bg-panel); padding: 1.5rem; border-radius: 16px; border: 1px solid var(--border-subtle); cursor: pointer; transition: all 0.3s; }
.bento-card:hover { transform: translateY(-5px); border-color: var(--accent-gold); }
.bento-card svg { color: var(--accent-gold); margin-bottom: 10px; }

.chat-messages { flex: 1; overflow-y: auto; padding: 1rem; background: var(--bg-panel); border: 1px solid var(--border-subtle); border-radius: 12px; margin-bottom: 1rem; }
.message-bubble { padding: 12px 18px; border-radius: 12px; line-height: 1.6; max-width: 80%; }
.message-bubble.ai { background: var(--bg-app); color: var(--text-primary); align-self: flex-start; }
.message-bubble.user { background: var(--accent-gold); color: #0f172a; align-self: flex-end; }

/* Argument Toggle */
.argument-toggle { background: var(--bg-app); padding: 6px; border-radius: 10px; display: flex; gap: 0; margin-bottom: 2rem; border: 1px solid var(--border-subtle); }
.argument-toggle button { flex: 1; background: transparent; border: none; padding: 12px; color: var(--text-secondary); font-weight: 600; cursor: pointer; border-radius: 8px; transition: all 0.2s; }
.argument-toggle button.active { background: var(--bg-panel); color: var(--text-primary); box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
[data-theme="dark"] .argument-toggle button.active { background: #ffffff; color: #0f172a; }

/* NEW: Enhanced Predictor UI */
.prediction-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-subtle); padding-bottom: 1rem; }
.confidence-badge { background: rgba(197, 160, 89, 0.1); color: var(--accent-gold); padding: 6px 14px; border-radius: 20px; font-weight: 700; font-size: 0.85rem; border: 1px solid var(--accent-gold); }
[data-theme="dark"] .confidence-badge { background: rgba(197, 160, 89, 0.2); }

.outcome-box { background: var(--bg-app); padding: 1.5rem; border-radius: 8px; margin-bottom: 1.5rem; border-left: 4px solid var(--accent-gold); }
.outcome-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-secondary); margin-bottom: 0.5rem; font-weight: 700; }
.outcome-text { font-family: var(--font-serif); font-size: 1.3rem; color: var(--text-primary); line-height: 1.5; }

.reasoning-box h4 { font-size: 1rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
.reasoning-box p { color: var(--text-primary); line-height: 1.7; font-size: 1rem; }

.fade-in { animation: fadeIn 0.5s ease; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
`;

// --- AUTH CONTEXT ---
const AuthContext = createContext();
const useAuth = () => useContext(AuthContext);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof window.__initial_auth_token !== 'undefined' && window.__initial_auth_token) {
          await signInWithCustomToken(auth, window.__initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) { console.error("Auth init failed", error); }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); });
    return () => unsubscribe();
  }, []);

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, logout, loading }}>
      {!loading ? children : (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#c5a059' }}>
          Loading Judicio...
        </div>
      )}
    </AuthContext.Provider>
  );
};

// --- ICONS ---
const iconProps = { width: "24", height: "24", fill: "none", stroke: "currentColor", strokeWidth: "2" };
const BotIcon = () => <svg {...iconProps}><path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></svg>;
const ScaleIcon = () => <svg {...iconProps}><path d="m16 16 3-8 3 8c-2 1-4 1-6 0" /><path d="m2 16 3-8 3 8c-2 1-4 1-6 0" /><path d="M7 21h10" /><path d="M12 3v18" /><path d="M3 7h2" /><path d="M19 7h2" /></svg>;
const FileTextIcon = () => <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7l-6-5z" /><polyline points="14 2 14 7 19 7" /></svg>;
const WaypointsIcon = () => <svg {...iconProps}><circle cx="12" cy="12" r="3" /><path d="M12 19v-3.5" /><path d="M12 8.5V5" /><path d="M5 12h3.5" /><path d="M15.5 12H19" /></svg>;
const SwordsIcon = () => <svg {...iconProps}><path d="m14.5 2-2.5 2.5 5 5L19.5 7" /><path d="m9.5 7-5 5 2.5 2.5 5-5" /><path d="M2.5 21.5 7 17" /><path d="m17 7-5 5" /></svg>;
const DashboardIcon = () => <svg {...iconProps}><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></svg>;
const SendIcon = () => <svg {...iconProps} strokeWidth="2.5"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>;
const UploadCloudIcon = () => <svg {...iconProps} style={{width: 48, height: 48, opacity: 0.5}}><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M12 12v9" /><path d="m16 16-4-4-4 4" /></svg>;
const SunIcon = () => (<svg {...iconProps}><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /></svg>);
const MoonIcon = () => (<svg {...iconProps}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>);

// --- COMPONENTS ---
const ThemeToggle = ({ theme, setTheme }) => (
  <div className="theme-toggle">
    <button className={`toggle-button ${theme === "light" ? "active" : ""}`} onClick={() => setTheme("light")}><SunIcon /></button>
    <button className={`toggle-button ${theme === "dark" ? "active" : ""}`} onClick={() => setTheme("dark")}><MoonIcon /></button>
  </div>
);

const CaseFlowPage = ({ logActivity }) => {
  const [timeline, setTimeline] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [facts, setFacts] = useState("Between 12 March 2024 and 28 May 2024, the employee’s document access activity shows a clear escalation, beginning with occasional log entries and rising to daily access attempts by mid-April, followed by multiple after-hours retrieval events between 22–28 May. The spike in access frequency corresponds with the period immediately preceding the external contract negotiations recorded on 30 May 2024, suggesting a possible motive for information extraction. Timestamp visualizations across these dates highlight a progressive pattern rather than isolated incidents, supporting predictions that—if the pattern had continued into June—unauthorized data transfer would be highly probable. These dated events provide a chronological basis for arguing intentional and premeditated document access rather than accidental or incidental exposure.");

  const handleGen = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/generate-timeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseFacts: facts }),
      });
      const data = await res.json();
      if (data && Array.isArray(data)) {
        setTimeline(data);
        logActivity({ action: "Generated Timeline", icon: <WaypointsIcon /> });
      } else {
        alert("Failed to generate timeline. Check backend.");
      }
    } catch (e) { console.error(e); }
    setIsLoading(false);
  };

  return (
    <div className="page-container">
      <div className="page-header"><h1>Case Chronology</h1></div>
      <div className="card">
        <label className="legal-label">Case Facts</label>
        <textarea className="legal-textarea" rows="6" value={facts} onChange={(e) => setFacts(e.target.value)} />
        <button className="action-button" onClick={handleGen} disabled={isLoading}>{isLoading ? "Generating..." : "Generate Timeline"}</button>
      </div>
      {timeline.length > 0 && (
        <div className="card result-display fade-in">
          <div style={{ position: "relative", paddingLeft: "20px", borderLeft: "2px solid #c5a059" }}>
            {timeline.map((t, i) => (
              <div key={i} style={{ marginBottom: "20px", position: "relative" }}>
                <div style={{ position: "absolute", left: "-26px", top: "5px", width: "10px", height: "10px", background: "#c5a059", borderRadius: "50%" }}></div>
                <strong style={{ color: "var(--text-primary)" }}>{t.date}</strong>
                <p style={{ margin: "4px 0 0 0", color: "var(--text-secondary)" }}>{t.event}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const ArgumentsPage = ({ logActivity }) => {
  const [type, setType] = useState("for");
  const [argument, setArgument] = useState("Based on historical transaction logs, user behavior patterns, and anomaly detection indicators, we theorize that the observed irregular access activity is not random but part of a deliberate behavioral trend reflecting an increasing probability of intentional data extraction by the user. If access frequency continues at the current upward trajectory, predictive modeling indicates a high likelihood of subsequent unauthorized file transfer within the next operational cycle. Visualization of access timestamps and document sensitivity levels reinforces the correlation between elevated access frequency and restricted-file targeting, supporting the argument that the user’s actions are purposeful rather than accidental. Therefore, the evidence supports proactive intervention, as continued observation without restriction may result in measurable data-loss risk.");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

const handleGen = async () => {
  setIsLoading(true);
  setResults([]);

  try {
    const res = await fetch(`${API_BASE_URL}/generate-arguments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        coreArgument: argument, 
        argumentType: type 
      }),
    });

    let data = await res.json();

    // Safety: if backend returns object instead of array
    if (data && data.arguments) {
      data = data.arguments;
    }

    // Force minimum 3 arguments
    while (data.length < 3) {
      data.push({
        title: `Legal Argument ${data.length + 1}`,
        content: "Based on permissible legal inference, a logical argument can be constructed supporting the position through statutory context and circumstantial analysis."
      });
    }

    setResults(data);
    logActivity({ action: "Generated Arguments", icon: <SwordsIcon /> });

  } catch (e) { 
    console.error(e);
    setResults([
      { title: "Server Error", content: "Unable to generate arguments due to connectivity or server-side issue." }
    ]);
  }

  setIsLoading(false);
};


  return (
    <div className="page-container">
      <div className="page-header"><h1>Legal Strategy</h1></div>

      <div className="card">
        <div className="argument-toggle">
          <button className={type === "for" ? "active" : ""} onClick={() => setType("for")}>Prosecution</button>
          <button className={type === "against" ? "active" : ""} onClick={() => setType("against")}>Defense</button>
        </div>

        <label className="legal-label">Core Argument</label>
        <textarea 
          className="legal-textarea"
          rows="6"
          value={argument}
          onChange={(e) => setArgument(e.target.value)}
        />

        <button className="action-button" onClick={handleGen} disabled={isLoading}>
          {isLoading ? "Generating..." : "Generate Legal Arguments"}
        </button>
      </div>

{results.length > 0 && (
  <div style={{ marginTop: "2rem" }}>
  {results && results.length > 0 ? (
    results.map((r, i) => (
      <div 
        key={i}
        className="card fade-in"
        style={{
          borderLeft: "4px solid var(--accent-gold)",
          padding: "1.2rem",
          marginBottom: "1rem",
          background: "var(--bg-panel)"
        }}
      >
        <h3 style={{
          margin: 0,
          marginBottom: "6px",
          fontSize: "1.2rem",
          fontWeight: "700",
          color: "var(--accent-gold)"
        }}>
          {(r.title && r.title !== "") ? r.title : `Legal Argument ${i+1}`}
        </h3>

        <p style={{
          margin: 0,
          fontSize: "0.97rem",
          color: "var(--text-primary)",
          lineHeight: "1.7"
        }}>
          {(r.content && r.content !== "") 
            ? r.content 
            : "Based on inferred reasoning, this argument supports the legal position through logical interpretation, available data patterns, and statutory context."}
        </p>
      </div>
    ))
  ) : (
    <p style={{ color: "var(--text-secondary)" }}>No arguments yet.</p>
  )}
</div>
)}


    </div>
  );
};



const DocumentAnalyzerPage = ({ logActivity }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("document", file);
    try {
      const res = await fetch(`${API_BASE_URL}/api/analyze-document`, { method: "POST", body: formData });
      const data = await res.json();
      setResult(data);
      logActivity({ action: `Analyzed: ${file.name}`, icon: <FileTextIcon /> });
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  return (
    <div className="page-container">
      <div className="page-header"><h1>Document Review</h1></div>
      <div className="card">
        <input 
          type="file" 
          id="file-upload" 
          onChange={(e) => setFile(e.target.files[0])} 
          accept=".pdf,.docx,.txt" 
          style={{ display: "none" }} 
        />
        <label htmlFor="file-upload" className="upload-label">
          <UploadCloudIcon />
          <p>{file ? <strong>{file.name}</strong> : "Drag contract here or click to upload"}</p>
        </label>
        <button className="action-button" onClick={handleAnalyze} disabled={!file || loading}>{loading ? "Analyzing..." : "Analyze Contract"}</button>
      </div>
      {result && (
        <div className="card fade-in">
          <h3>Summary</h3>
          <p>{result.summary || "No summary available."}</p>
          {result.clauses && Object.entries(result.clauses).map(([k, v]) => (
             <div key={k} style={{marginTop: '1rem'}}>
               <strong style={{textTransform:'capitalize'}}>{k.replace('_', ' ')}</strong>
               <p>{Array.isArray(v) ? v.join('. ') : (v || "No clause text found")}</p>
             </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ChatbotPage = ({ logActivity }) => {
  const [messages, setMessages] = useState([{ id: 1, sender: "ai", text: "Ready for your legal query." }]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  useEffect(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setMessages(prev => [...prev, { id: Date.now(), sender: "user", text: userMsg }]);
    setInput("");
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: userMsg }) });
      const data = await res.json();
      setMessages(prev => [...prev, { id: Date.now()+1, sender: "ai", text: data.text }]);
      logActivity({ action: "Chat Query", icon: <BotIcon /> });
    } catch { setMessages(prev => [...prev, { id: Date.now()+1, sender: "ai", text: "Error connecting to server." }]); }
    setIsLoading(false);
  };

  return (
    <div className="page-container" style={{height:'100%', display:'flex', flexDirection:'column'}}>
      <div className="page-header"><h1>Legal Advisor</h1></div>
      <div className="chat-messages">
        {messages.map(m => (
          <div key={m.id} style={{display:'flex', justifyContent: m.sender==='user'?'flex-end':'flex-start', marginBottom:'1rem'}}>
             <div className={`message-bubble ${m.sender}`} dangerouslySetInnerHTML={{ __html: marked(m.text) }} />
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div style={{display:'flex', gap:'10px'}}>
        <input className="legal-input" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleSend()} />
        <button className="action-button" style={{width:'auto', marginTop:0}} onClick={handleSend}><SendIcon /></button>
      </div>
    </div>
  );
};

const CasePredictorPage = ({ logActivity }) => {
  const [caseType, setCaseType] = useState("Breach of Contract");
  const [jurisdiction, setJurisdiction] = useState("Supreme Court of India");
  const [summary, setSummary] = useState("Based on historical transaction logs, user behavior patterns, and anomaly detection indicators, we theorize that the observed irregular access activity is not random but part of a deliberate behavioral trend reflecting an increasing probability of intentional data extraction by the user. If access frequency continues at the current upward trajectory, predictive modeling indicates a high likelihood of subsequent unauthorized file transfer within the next operational cycle. Visualization of access timestamps and document sensitivity levels reinforces the correlation between elevated access frequency and restricted-file targeting, supporting the argument that the user’s actions are purposeful rather than accidental. Therefore, the evidence supports proactive intervention, as continued observation without restriction may result in measurable data-loss risk.");
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePredict = async () => {
    setLoading(true);
    setPrediction(null);
    try {
      const res = await fetch(`${API_BASE_URL}/predict-outcome`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseType, jurisdiction, summary }),
      });

      const data = await res.json();

      // 🔥 always return complete object safely even if empty
      setPrediction({
        outcome: data?.outcome || "No verdict conclusion available.",
        confidence: data?.confidence || "Unknown",
        reasoning: data?.reasoning || "Legal reasoning unavailable due to insufficient data input.",
        factors_for: Array.isArray(data?.factors_for) ? data.factors_for : [],
        factors_against: Array.isArray(data?.factors_against) ? data.factors_against : []
      });

      logActivity({ action: "Prediction", icon: <ScaleIcon /> });
    } catch (e) {
      console.error(e);
      setPrediction({
        outcome: "Could not connect to legal decision service.",
        confidence: "Low",
        reasoning: "The system encountered a network or server issue.",
        factors_for: [],
        factors_against: []
      });
    }
    setLoading(false);
  };

  return (
    <div className="page-container">
      <div className="page-header"><h1>Outcome Predictor</h1></div>
      <div className="card">
      
        <label className="legal-label">Case Type</label>
        <input className="legal-input" value={caseType} onChange={e=>setCaseType(e.target.value)} />

        <label className="legal-label">Jurisdiction</label>
        <input className="legal-input" value={jurisdiction} onChange={e=>setJurisdiction(e.target.value)} />

        <label className="legal-label">Summary / Facts</label>
        <textarea className="legal-textarea" value={summary} onChange={e=>setSummary(e.target.value)} />

        <button className="action-button" onClick={handlePredict} disabled={loading}>
          {loading ? "Predicting..." : "Forecast"}
        </button>
      </div>

      {prediction && (
        <div className="card fade-in">

          <div className="prediction-header">
            <h3>🏛 Legal Forecast</h3>
            <span className="confidence-badge">
              Confidence: {prediction.confidence}
            </span>
          </div>

          <div className="outcome-box">
            <div className="outcome-label">Predicted Verdict</div>
            <div className="outcome-text">{prediction.outcome}</div>
          </div>

          <div className="reasoning-box">
            <h4>Legal Reasoning</h4>
            <p>{prediction.reasoning}</p>
          </div>

          <div style={{marginTop:"1.5rem"}}>
            <h3>Factors In Favour:</h3>
            <ul>
              {prediction.factors_for.length > 0 
                ? prediction.factors_for.map((f,i)=><li key={i}>{f}</li>)
                : <li>No positive factors identified.</li>}
            </ul>
          </div>

          <div style={{marginTop:"1.5rem"}}>
            <h3>Factors Against:</h3>
            <ul>
              {prediction.factors_against.length > 0 
                ? prediction.factors_against.map((f,i)=><li key={i}>{f}</li>)
                : <li>No opposing factors identified.</li>}
            </ul>
          </div>

        </div>
      )}
    </div>
  );
};

const DashboardPage = ({ setCurrentPage }) => (
  <div className="page-container">
    <div className="page-header">
      <h1>Dashboard</h1>
      <p style={{ color: "var(--text-secondary)", marginTop: "5px", fontSize: "1.05rem" }}>
        Choose a legal intelligence module to begin.
      </p>
    </div>

    <div className="dashboard-grid">
      
      <div className="dashboard-card" onClick={() => setCurrentPage("chatbot")}>
        <div className="card-icon"><BotIcon /></div>
        <div className="card-title">Advisor AI</div>
        <div className="card-desc">
          Ask legal questions and receive expert-style reasoning referencing IPC, CrPC, Contract Law and legal principles.
        </div>
      </div>

      <div className="dashboard-card" onClick={() => setCurrentPage("predictor")}>
        <div className="card-icon"><ScaleIcon /></div>
        <div className="card-title">Outcome Predictor</div>
        <div className="card-desc">
          Predict case verdicts, legal probability, strengths, weaknesses, confidence scoring, and reasoning.
        </div>
      </div>

      <div className="dashboard-card" onClick={() => setCurrentPage("analyzer")}>
        <div className="card-icon"><FileTextIcon /></div>
        <div className="card-title">Document Review</div>
        <div className="card-desc">
          Upload legal documents (PDF / Word) and receive clause extraction, risk mapping, and actionable insights.
        </div>
      </div>

      <div className="dashboard-card" onClick={() => setCurrentPage("visualizer")}>
        <div className="card-icon"><WaypointsIcon /></div>
        <div className="card-title">Case Timeline</div>
        <div className="card-desc">
          Generate chronological sequences of events and see case-flow progression in visual format.
        </div>
      </div>

      <div className="dashboard-card" onClick={() => setCurrentPage("arguments")}>
        <div className="card-icon"><SwordsIcon /></div>
        <div className="card-title">Legal Strategy</div>
        <div className="card-desc">
          Generate prosecution & defense arguments, structured legal positions, and strategic reasoning.
        </div>
      </div>

    </div>
  </div>
);


// --- APP LAYOUT (Split to Fix Context Error) ---
const AppLayout = () => {
  const { logout } = useAuth();
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [activityLog, setActivityLog] = useState([]);
  const [theme, setTheme] = useState("light");

  useEffect(() => document.body.setAttribute("data-theme", theme), [theme]);
  const logActivity = (act) => setActivityLog(prev => [{ ...act, timestamp: new Date().toLocaleTimeString() }, ...prev.slice(0, 4)]);

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard": return <DashboardPage setCurrentPage={setCurrentPage} />;
      case "chatbot": return <ChatbotPage logActivity={logActivity} />;
      case "predictor": return <CasePredictorPage logActivity={logActivity} />;
      case "analyzer": return <DocumentAnalyzerPage logActivity={logActivity} />;
      case "visualizer": return <CaseFlowPage logActivity={logActivity} />;
      case "arguments": return <ArgumentsPage logActivity={logActivity} />;
      default: return <DashboardPage />;
    }
  };

  return (
    <div className="app-container">
      <style>{styles}</style>
      <aside className="sidebar">
        <div className="sidebar-header"><ScaleIcon /><h1 className="sidebar-title">Judicio</h1></div>
        <nav className="sidebar-nav">
          {["dashboard", "chatbot", "analyzer", "predictor", "visualizer", "arguments"].map(p => (
            <button key={p} onClick={() => setCurrentPage(p)} className={`nav-button ${currentPage === p ? "active" : ""}`}>
              <span style={{textTransform:'capitalize'}}>{p}</span>
            </button>
          ))}
        </nav>
        <div className="theme-toggle-container">
          <ThemeToggle theme={theme} setTheme={setTheme} />
          <button onClick={logout} className="nav-button logout">Sign Out</button>
        </div>
      </aside>
      <main className="main-content">{renderPage()}</main>
    </div>
  );
};

// --- ROOT COMPONENT (Wraps AppLayout with AuthProvider) ---
export default function MainApp() {
  return (
    <AuthProvider>
      <AppLayout />
    </AuthProvider>
  );
}
