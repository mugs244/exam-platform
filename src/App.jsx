import { useState, useEffect, useRef, useCallback } from "react";

const ANTHROPIC_API = "https://api.anthropic.com/v1/messages";
const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY || "";

const ACCENT = "#2D6BE4";
const ACCENT_LIGHT = "#EBF1FD";
const SUCCESS = "#16A34A";
const DANGER = "#DC2626";
const WARN = "#D97706";
const BG = "#F7F8FC";
const CARD = "#FFFFFF";
const BORDER = "#E4E7EF";
const TEXT = "#111827";
const MUTED = "#6B7280";

const styles = {
  app: { minHeight: "100vh", background: BG, fontFamily: "'Inter', system-ui, sans-serif", color: TEXT },
  nav: { background: CARD, borderBottom: `1px solid ${BORDER}`, padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 },
  navBrand: { fontWeight: 700, fontSize: 18, letterSpacing: "-0.4px", color: TEXT },
  navDot: { width: 8, height: 8, borderRadius: "50%", background: ACCENT, display: "inline-block", marginRight: 8 },
  tabRow: { display: "flex", gap: 4, background: "#F1F3F9", padding: 4, borderRadius: 10 },
  tab: (active) => ({ padding: "7px 18px", borderRadius: 7, border: "none", cursor: "pointer", fontWeight: 500, fontSize: 13, transition: "all 0.15s", background: active ? CARD : "transparent", color: active ? TEXT : MUTED, boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none" }),
  main: { maxWidth: 960, margin: "0 auto", padding: "28px 20px" },
  section: { marginBottom: 28 },
  h2: { fontSize: 20, fontWeight: 700, marginBottom: 4, letterSpacing: "-0.3px" },
  sub: { fontSize: 13, color: MUTED, marginBottom: 20 },
  card: { background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "20px 24px", marginBottom: 16 },
  uploadZone: (drag) => ({ border: `2px dashed ${drag ? ACCENT : BORDER}`, borderRadius: 14, padding: "40px 24px", textAlign: "center", cursor: "pointer", transition: "all 0.2s", background: drag ? ACCENT_LIGHT : CARD }),
  btn: (variant = "primary", sm = false) => ({
    padding: sm ? "7px 16px" : "10px 22px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 600,
    fontSize: sm ? 13 : 14, transition: "all 0.15s",
    background: variant === "primary" ? ACCENT : variant === "success" ? SUCCESS : variant === "danger" ? DANGER : variant === "ghost" ? "transparent" : "#F1F3F9",
    color: variant === "primary" || variant === "success" || variant === "danger" ? "#fff" : variant === "ghost" ? MUTED : TEXT,
    border: variant === "ghost" ? `1px solid ${BORDER}` : "none"
  }),
  badge: (color) => ({ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: color === "green" ? "#DCFCE7" : color === "red" ? "#FEE2E2" : color === "blue" ? ACCENT_LIGHT : color === "amber" ? "#FEF3C7" : "#F1F3F9", color: color === "green" ? SUCCESS : color === "red" ? DANGER : color === "blue" ? ACCENT : color === "amber" ? WARN : MUTED }),
  input: { width: "100%", padding: "10px 14px", border: `1px solid ${BORDER}`, borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", background: CARD, color: TEXT, boxSizing: "border-box" },
  textarea: { width: "100%", padding: "10px 14px", border: `1px solid ${BORDER}`, borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", background: CARD, color: TEXT, boxSizing: "border-box", resize: "vertical", minHeight: 80 },
  select: { padding: "9px 14px", border: `1px solid ${BORDER}`, borderRadius: 8, fontSize: 14, background: CARD, color: TEXT, outline: "none", fontFamily: "inherit" },
  label: { fontSize: 13, fontWeight: 600, color: MUTED, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.4px" },
  progress: (pct, color = ACCENT) => ({ height: 6, borderRadius: 3, background: BORDER, position: "relative", overflow: "hidden", width: "100%" }),
  progressFill: (pct, color = ACCENT) => ({ position: "absolute", left: 0, top: 0, height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.4s" }),
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 },
  stat: { background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: "16px 20px" },
  statNum: { fontSize: 28, fontWeight: 700, letterSpacing: "-1px", marginBottom: 2 },
  statLabel: { fontSize: 12, color: MUTED, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px" },
  qCard: (status) => ({ background: CARD, border: `1.5px solid ${status === "correct" ? "#BBF7D0" : status === "wrong" ? "#FECACA" : BORDER}`, borderRadius: 12, padding: "18px 20px", marginBottom: 12, transition: "border-color 0.2s" }),
  spinner: { width: 20, height: 20, border: `2px solid ${BORDER}`, borderTop: `2px solid ${ACCENT}`, borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" },
  liveRow: { display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, marginBottom: 8 },
  liveDot: (active) => ({ width: 8, height: 8, borderRadius: "50%", background: active ? SUCCESS : MUTED, flexShrink: 0 }),
  stepDot: (done) => ({ width: 10, height: 10, borderRadius: "50%", background: done ? ACCENT : BORDER, flexShrink: 0 }),
};

// ---------- helpers ----------
function parsePdfText(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const cleaned = text.replace(/[^\x20-\x7E\n]/g, " ").replace(/\s+/g, " ").slice(0, 8000);
      resolve(cleaned.trim() || "Sample document content about photosynthesis, cell biology, and genetic inheritance.");
    };
    reader.readAsText(file);
  });
}

async function callClaude(messages, systemPrompt) {
  const res = await fetch(ANTHROPIC_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 1000, system: systemPrompt, messages }),
  });
  const data = await res.json();
  return data.content?.map(b => b.text || "").join("") || "";
}

async function generateQuestions(docText, count, types) {
  const typeStr = types.join(", ");
  const system = `You are an exam generator. Return ONLY valid JSON, no markdown, no explanation. The JSON must be an array of question objects.`;
  const prompt = `Generate ${count} exam questions from this content. Types to use: ${typeStr}.

Content: ${docText.slice(0, 4000)}

Return a JSON array. Each object must have:
- "id": number (1,2,3...)
- "type": "mcq" | "short_answer" | "true_false"
- "question": string
- "options": array of 4 strings (only for mcq, null otherwise)
- "correct_answer": string (for mcq: the correct option text; for true_false: "True" or "False"; for short_answer: model answer)
- "explanation": string (brief explanation of the correct answer)
- "page_hint": string (e.g. "Section 2" or "Introduction")

Respond with ONLY the JSON array.`;

  const raw = await callClaude([{ role: "user", content: prompt }], system);
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

async function gradeAnswer(question, studentAnswer) {
  const system = "You are a fair exam grader. Return ONLY JSON.";
  const prompt = `Grade this answer.

Question: ${question.question}
Type: ${question.type}
Correct answer: ${question.correct_answer}
Student answer: ${studentAnswer}

Return JSON: {"correct": boolean, "score": number (0-100), "feedback": "brief 1-sentence feedback"}`;
  const raw = await callClaude([{ role: "user", content: prompt }], system);
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

// ---------- Instructor View ----------
function InstructorView({ exam, setExam, liveSession, setLiveSession }) {
  const [step, setStep] = useState(exam ? 3 : 0);
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [config, setConfig] = useState({ count: 8, types: ["mcq", "true_false", "short_answer"] });
  const [generating, setGenerating] = useState(false);
  const [editingQ, setEditingQ] = useState(null);
  const [shareLink] = useState("exam-" + Math.random().toString(36).slice(2, 8).toUpperCase());
  const [copied, setCopied] = useState(false);
  const fileRef = useRef();

  const handleFile = (f) => { setFile(f); setStep(1); };
  const handleDrop = (e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); };

  const generate = async () => {
    setStep(2); setGenerating(true);
    try {
      const text = await parsePdfText(file);
      const qs = await generateQuestions(text, config.count, config.types);
      setExam({ questions: qs, title: file.name.replace(/\.[^.]+$/, ""), shareCode: shareLink, createdAt: new Date() });
      setStep(3);
    } catch (e) {
      alert("Generation failed: " + e.message);
      setStep(1);
    } finally { setGenerating(false); }
  };

  const goLive = () => { setLiveSession({ code: shareLink, students: [], active: true }); setStep(4); };
  const copyLink = () => { navigator.clipboard.writeText(shareLink); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const typeLabels = { mcq: "Multiple choice", true_false: "True / False", short_answer: "Short answer" };

  if (step === 4 && liveSession) {
    const students = liveSession.students || [];
    const completed = students.filter(s => s.submitted);
    const avgScore = completed.length ? Math.round(completed.reduce((a, s) => a + (s.score || 0), 0) / completed.length) : null;

    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div>
            <h2 style={styles.h2}>Live session</h2>
            <p style={styles.sub}>{exam.title} · Code: <strong>{shareLink}</strong> · {students.length} joined</p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button style={styles.btn("ghost")} onClick={() => setStep(3)}>← Back to exam</button>
            <span style={styles.badge("green")}>● Live</span>
          </div>
        </div>

        <div style={styles.grid3}>
          {[{ label: "Students joined", val: students.length, color: ACCENT },
            { label: "Submitted", val: completed.length, color: SUCCESS },
            { label: "Avg score", val: avgScore !== null ? avgScore + "%" : "—", color: avgScore >= 70 ? SUCCESS : avgScore >= 50 ? WARN : DANGER }
          ].map(s => (
            <div key={s.label} style={styles.stat}>
              <div style={{ ...styles.statNum, color: s.color }}>{s.val}</div>
              <div style={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ ...styles.card, marginTop: 16 }}>
          <p style={{ ...styles.label, marginBottom: 14 }}>Students</p>
          {students.length === 0 && (
            <div style={{ textAlign: "center", padding: "32px 0", color: MUTED }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>⏳</div>
              <div style={{ fontSize: 14 }}>Waiting for students to join with code <strong>{shareLink}</strong></div>
            </div>
          )}
          {students.map(s => {
            const pct = exam.questions.length ? Math.round((s.currentQ || 0) / exam.questions.length * 100) : 0;
            return (
              <div key={s.id} style={styles.liveRow}>
                <div style={styles.liveDot(!s.submitted)}></div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</span>
                    <span style={{ fontSize: 13, color: MUTED }}>
                      {s.submitted ? "Submitted" : `Q${(s.currentQ || 0) + 1} of ${exam.questions.length}`}
                    </span>
                  </div>
                  <div style={styles.progress(pct)}>
                    <div style={styles.progressFill(s.submitted ? 100 : pct, s.submitted ? SUCCESS : ACCENT)}></div>
                  </div>
                </div>
                {s.submitted && s.score !== undefined && (
                  <span style={styles.badge(s.score >= 70 ? "green" : s.score >= 50 ? "amber" : "red")}>{s.score}%</span>
                )}
                {s.answers && (
                  <div style={{ display: "flex", gap: 3 }}>
                    {s.answers.map((a, i) => (
                      <div key={i} style={{ width: 8, height: 8, borderRadius: 2, background: a.correct ? SUCCESS : a.correct === false ? DANGER : BORDER }}></div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {completed.length > 0 && (
          <div style={styles.card}>
            <p style={{ ...styles.label, marginBottom: 14 }}>Question accuracy</p>
            {exam.questions.map((q, i) => {
              const attempts = completed.filter(s => s.answers?.[i]);
              const correct = attempts.filter(s => s.answers?.[i]?.correct).length;
              const pct = attempts.length ? Math.round(correct / attempts.length * 100) : 0;
              return (
                <div key={q.id} style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>Q{i + 1}: {q.question.slice(0, 60)}…</span>
                    <span style={{ fontSize: 13, color: pct >= 70 ? SUCCESS : pct >= 40 ? WARN : DANGER, fontWeight: 600 }}>{pct}%</span>
                  </div>
                  <div style={styles.progress(pct)}>
                    <div style={styles.progressFill(pct, pct >= 70 ? SUCCESS : pct >= 40 ? WARN : DANGER)}></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {step < 3 && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
          {["Upload", "Configure", "Generate"].map((s, i) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={styles.stepDot(i <= step)}></div>
              <span style={{ fontSize: 13, fontWeight: i === step ? 600 : 400, color: i === step ? TEXT : MUTED }}>{s}</span>
              {i < 2 && <div style={{ width: 24, height: 1, background: BORDER }}></div>}
            </div>
          ))}
        </div>
      )}

      {step === 0 && (
        <div>
          <h2 style={styles.h2}>Upload your document</h2>
          <p style={styles.sub}>PDF, TXT, or any text file — the AI reads it and builds the exam</p>
          <div style={styles.uploadZone(drag)} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={handleDrop} onClick={() => fileRef.current.click()}>
            <input ref={fileRef} type="file" style={{ display: "none" }} accept=".pdf,.txt,.docx" onChange={e => e.target.files[0] && handleFile(e.target.files[0])} />
            <div style={{ fontSize: 36, marginBottom: 12 }}>📄</div>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>Drop your file here</div>
            <div style={{ fontSize: 13, color: MUTED }}>or click to browse · PDF, TXT, DOCX</div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div>
          <h2 style={styles.h2}>Configure the exam</h2>
          <p style={styles.sub}>File: <strong>{file?.name}</strong></p>
          <div style={styles.card}>
            <div style={styles.grid2}>
              <div>
                <label style={styles.label}>Number of questions</label>
                <input style={styles.input} type="number" min={3} max={25} value={config.count} onChange={e => setConfig(c => ({ ...c, count: +e.target.value }))} />
              </div>
              <div>
                <label style={styles.label}>Question types</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[["mcq", "Multiple choice"], ["true_false", "True / False"], ["short_answer", "Short answer"]].map(([v, l]) => (
                    <label key={v} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
                      <input type="checkbox" checked={config.types.includes(v)} onChange={e => setConfig(c => ({ ...c, types: e.target.checked ? [...c.types, v] : c.types.filter(t => t !== v) }))} />
                      {l}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button style={styles.btn("ghost")} onClick={() => setStep(0)}>← Back</button>
            <button style={styles.btn()} onClick={generate} disabled={config.types.length === 0}>Generate exam →</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div style={{ textAlign: "center", padding: "60px 0" }}>
          <div style={{ ...styles.spinner, width: 40, height: 40, border: `3px solid ${BORDER}`, borderTop: `3px solid ${ACCENT}`, margin: "0 auto 20px" }}></div>
          <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 8 }}>Generating {config.count} questions…</div>
          <div style={{ fontSize: 13, color: MUTED }}>Analysing your document and building {config.types.map(t => typeLabels[t]).join(", ")} questions</div>
        </div>
      )}

      {step === 3 && exam && (
        <div>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
            <div>
              <h2 style={styles.h2}>{exam.title}</h2>
              <p style={styles.sub}>{exam.questions.length} questions · ready to send</p>
            </div>
            <button style={styles.btn()} onClick={goLive}>▶ Start live session</button>
          </div>

          <div style={{ ...styles.card, background: ACCENT_LIGHT, border: `1px solid ${ACCENT}22` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 12, color: ACCENT, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Student access code</div>
                <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "3px", color: TEXT }}>{shareLink}</div>
              </div>
              <button style={styles.btn("ghost", true)} onClick={copyLink}>{copied ? "Copied ✓" : "Copy code"}</button>
            </div>
          </div>

          {exam.questions.map((q, i) => (
            <div key={q.id} style={styles.qCard()}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <span style={{ ...styles.badge("blue"), minWidth: 28, justifyContent: "center" }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                    <span style={styles.badge(q.type === "mcq" ? "blue" : q.type === "true_false" ? "amber" : "green")}>{typeLabels[q.type]}</span>
                    {q.page_hint && <span style={styles.badge("")}>{q.page_hint}</span>}
                  </div>
                  {editingQ === i ? (
                    <div>
                      <textarea style={styles.textarea} value={q.question} onChange={e => { const qs = [...exam.questions]; qs[i] = { ...q, question: e.target.value }; setExam(ex => ({ ...ex, questions: qs })); }} />
                      <button style={styles.btn("ghost", true)} onClick={() => setEditingQ(null)}>Done</button>
                    </div>
                  ) : (
                    <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 10 }}>{q.question}</div>
                  )}
                  {q.type === "mcq" && q.options && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                      {q.options.map((opt, j) => (
                        <div key={j} style={{ padding: "7px 12px", borderRadius: 7, fontSize: 13, background: opt === q.correct_answer ? "#DCFCE7" : "#F9FAFB", border: `1px solid ${opt === q.correct_answer ? "#BBF7D0" : BORDER}`, color: opt === q.correct_answer ? SUCCESS : TEXT, fontWeight: opt === q.correct_answer ? 600 : 400 }}>
                          {String.fromCharCode(65 + j)}. {opt}
                        </div>
                      ))}
                    </div>
                  )}
                  {q.type === "true_false" && (
                    <div style={{ display: "flex", gap: 8 }}>
                      {["True", "False"].map(v => (
                        <div key={v} style={{ padding: "7px 18px", borderRadius: 7, fontSize: 13, background: v === q.correct_answer ? "#DCFCE7" : "#F9FAFB", border: `1px solid ${v === q.correct_answer ? "#BBF7D0" : BORDER}`, color: v === q.correct_answer ? SUCCESS : TEXT, fontWeight: v === q.correct_answer ? 600 : 400 }}>{v}</div>
                      ))}
                    </div>
                  )}
                  {q.type === "short_answer" && (
                    <div style={{ fontSize: 13, color: SUCCESS, background: "#DCFCE7", padding: "8px 12px", borderRadius: 7, border: "1px solid #BBF7D0" }}>
                      ✓ Model answer: {q.correct_answer}
                    </div>
                  )}
                </div>
                <button style={{ ...styles.btn("ghost", true), padding: "6px 10px", fontSize: 12 }} onClick={() => setEditingQ(editingQ === i ? null : i)}>Edit</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Student View ----------
function StudentView({ exam, liveSession, setLiveSession }) {
  const [phase, setPhase] = useState("join");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [grading, setGrading] = useState(false);
  const [results, setResults] = useState(null);
  const [studentId] = useState("s" + Math.random().toString(36).slice(2, 6));

  const registerStudent = (sid, sname) => {
    setLiveSession(prev => prev ? ({ ...prev, students: [...(prev.students || []).filter(s => s.id !== sid), { id: sid, name: sname, currentQ: 0, submitted: false, answers: [] }] }) : prev);
  };

  const updateProgress = useCallback((sid, qIdx, answersArr) => {
    setLiveSession(prev => prev ? ({ ...prev, students: prev.students.map(s => s.id === sid ? { ...s, currentQ: qIdx, answers: answersArr } : s) }) : prev);
  }, [setLiveSession]);

  const submitStudent = (sid, answersArr, score) => {
    setLiveSession(prev => prev ? ({ ...prev, students: prev.students.map(s => s.id === sid ? { ...s, submitted: true, score, answers: answersArr } : s) }) : prev);
  };

  const join = () => {
    if (!name.trim()) { setError("Enter your name"); return; }
    if (!exam || code.trim().toUpperCase() !== exam.shareCode) { setError("Wrong access code"); return; }
    setError("");
    registerStudent(studentId, name.trim());
    setPhase("taking");
  };

  const q = exam?.questions[currentQ];

  const selectAnswer = (val) => setAnswers(prev => ({ ...prev, [currentQ]: val }));

  const next = () => {
    updateProgress(studentId, currentQ + 1, buildAnswerArr());
    if (currentQ < exam.questions.length - 1) setCurrentQ(i => i + 1);
  };

  const buildAnswerArr = () => exam.questions.map((_, i) => answers[i] !== undefined ? { answer: answers[i] } : null);

  const submit = async () => {
    setGrading(true);
    try {
      const graded = await Promise.all(exam.questions.map(async (q, i) => {
        const ans = answers[i] ?? "(no answer)";
        const result = await gradeAnswer(q, ans);
        return { ...result, question: q.question, yourAnswer: ans, correctAnswer: q.correct_answer, explanation: q.explanation, type: q.type };
      }));
      const score = Math.round(graded.reduce((a, g) => a + g.score, 0) / graded.length);
      const finalAnswers = graded.map(g => ({ correct: g.correct }));
      submitStudent(studentId, finalAnswers, score);
      setResults({ graded, score });
      setPhase("results");
    } catch (e) {
      alert("Grading error: " + e.message);
    } finally { setGrading(false); }
  };

  if (phase === "join") return (
    <div style={{ maxWidth: 420, margin: "60px auto" }}>
      <div style={{ ...styles.card, textAlign: "center", padding: "36px 32px" }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>📝</div>
        <h2 style={{ ...styles.h2, marginBottom: 4 }}>Join exam</h2>
        <p style={{ ...styles.sub, marginBottom: 24 }}>Enter your name and the access code from your instructor</p>
        <div style={{ marginBottom: 14, textAlign: "left" }}>
          <label style={styles.label}>Your name</label>
          <input style={styles.input} placeholder="Full name" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && join()} />
        </div>
        <div style={{ marginBottom: 20, textAlign: "left" }}>
          <label style={styles.label}>Access code</label>
          <input style={{ ...styles.input, textTransform: "uppercase", letterSpacing: "3px", fontWeight: 700, fontSize: 16 }} placeholder="XXXXXX" value={code} onChange={e => setCode(e.target.value.toUpperCase())} onKeyDown={e => e.key === "Enter" && join()} maxLength={12} />
        </div>
        {error && <p style={{ color: DANGER, fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <button style={{ ...styles.btn(), width: "100%" }} onClick={join}>Start exam →</button>
        {!exam && <p style={{ fontSize: 12, color: MUTED, marginTop: 12 }}>Switch to the Instructor tab to create an exam first</p>}
      </div>
    </div>
  );

  if (grading) return (
    <div style={{ textAlign: "center", padding: "80px 0" }}>
      <div style={{ ...styles.spinner, width: 44, height: 44, border: `3px solid ${BORDER}`, borderTop: `3px solid ${ACCENT}`, margin: "0 auto 20px" }}></div>
      <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 8 }}>Marking your answers…</div>
      <div style={{ fontSize: 13, color: MUTED }}>AI is reviewing each response</div>
    </div>
  );

  if (phase === "results" && results) {
    const correct = results.graded.filter(g => g.correct).length;
    return (
      <div>
        <div style={{ ...styles.card, background: results.score >= 70 ? "#DCFCE7" : results.score >= 50 ? "#FEF3C7" : "#FEE2E2", border: "none", textAlign: "center", padding: "32px" }}>
          <div style={{ fontSize: 52, fontWeight: 800, color: results.score >= 70 ? SUCCESS : results.score >= 50 ? WARN : DANGER, letterSpacing: "-2px" }}>{results.score}%</div>
          <div style={{ fontWeight: 600, fontSize: 16, marginTop: 4 }}>
            {correct} of {results.graded.length} correct · {results.score >= 70 ? "Well done!" : results.score >= 50 ? "Good effort" : "Keep practising"}
          </div>
        </div>

        {results.graded.map((g, i) => (
          <div key={i} style={styles.qCard(g.correct ? "correct" : "wrong")}>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>{g.correct ? "✅" : "❌"}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>Q{i + 1}: {g.question}</div>
                <div style={{ fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: MUTED }}>Your answer: </span>
                  <span style={{ color: g.correct ? SUCCESS : DANGER, fontWeight: 500 }}>{g.yourAnswer || "(no answer)"}</span>
                </div>
                {!g.correct && (
                  <div style={{ fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: MUTED }}>Correct answer: </span>
                    <span style={{ color: SUCCESS, fontWeight: 500 }}>{g.correctAnswer}</span>
                  </div>
                )}
                <div style={{ fontSize: 13, color: MUTED, borderTop: `1px solid ${BORDER}`, paddingTop: 8, marginTop: 8 }}>{g.feedback}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (phase === "taking" && q) {
    const answered = answers[currentQ] !== undefined;
    const pct = Math.round((currentQ) / exam.questions.length * 100);
    const isLast = currentQ === exam.questions.length - 1;
    const typeLabels = { mcq: "Multiple choice", true_false: "True / False", short_answer: "Short answer" };

    return (
      <div>
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: MUTED, fontWeight: 500 }}>Question {currentQ + 1} of {exam.questions.length}</span>
            <span style={styles.badge(q.type === "mcq" ? "blue" : q.type === "true_false" ? "amber" : "green")}>{typeLabels[q.type]}</span>
          </div>
          <div style={styles.progress(pct)}>
            <div style={styles.progressFill(pct)}></div>
          </div>
        </div>

        <div style={{ ...styles.card, padding: "28px 28px" }}>
          <div style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.5, marginBottom: 24 }}>{q.question}</div>

          {q.type === "mcq" && q.options && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {q.options.map((opt, j) => (
                <div key={j} onClick={() => selectAnswer(opt)} style={{ padding: "14px 18px", borderRadius: 10, border: `2px solid ${answers[currentQ] === opt ? ACCENT : BORDER}`, cursor: "pointer", background: answers[currentQ] === opt ? ACCENT_LIGHT : CARD, fontWeight: answers[currentQ] === opt ? 600 : 400, transition: "all 0.15s", display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ width: 26, height: 26, borderRadius: "50%", border: `2px solid ${answers[currentQ] === opt ? ACCENT : BORDER}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: answers[currentQ] === opt ? ACCENT : MUTED, flexShrink: 0 }}>{String.fromCharCode(65 + j)}</span>
                  {opt}
                </div>
              ))}
            </div>
          )}

          {q.type === "true_false" && (
            <div style={{ display: "flex", gap: 12 }}>
              {["True", "False"].map(v => (
                <div key={v} onClick={() => selectAnswer(v)} style={{ flex: 1, padding: "18px", borderRadius: 10, border: `2px solid ${answers[currentQ] === v ? ACCENT : BORDER}`, cursor: "pointer", background: answers[currentQ] === v ? ACCENT_LIGHT : CARD, textAlign: "center", fontWeight: 600, fontSize: 16, transition: "all 0.15s", color: answers[currentQ] === v ? ACCENT : TEXT }}>{v}</div>
              ))}
            </div>
          )}

          {q.type === "short_answer" && (
            <textarea style={styles.textarea} placeholder="Type your answer here…" value={answers[currentQ] || ""} onChange={e => selectAnswer(e.target.value)} rows={4} />
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}>
          <button style={styles.btn("ghost")} onClick={() => { if (currentQ > 0) setCurrentQ(i => i - 1); }} disabled={currentQ === 0}>← Previous</button>
          {isLast
            ? <button style={styles.btn("success")} onClick={submit} disabled={!answered}>Submit exam ✓</button>
            : <button style={styles.btn()} onClick={next} disabled={!answered}>Next →</button>
          }
        </div>
      </div>
    );
  }

  return null;
}

// ---------- Root ----------
export default function App() {
  const [tab, setTab] = useState("instructor");
  const [exam, setExam] = useState(null);
  const [liveSession, setLiveSession] = useState(null);

  return (
    <div style={styles.app}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } * { box-sizing: border-box; } input, textarea, select { font-family: inherit; } button:disabled { opacity: 0.45; cursor: not-allowed; }`}</style>
      <nav style={styles.nav}>
        <div style={styles.navBrand}><span style={styles.navDot}></span>ExamAI</div>
        <div style={styles.tabRow}>
          <button style={styles.tab(tab === "instructor")} onClick={() => setTab("instructor")}>Instructor</button>
          <button style={styles.tab(tab === "student")} onClick={() => setTab("student")}>Student</button>
        </div>
        <div style={{ fontSize: 13, color: MUTED }}>
          {liveSession?.active ? <span style={styles.badge("green")}>● Session live</span> : exam ? <span style={styles.badge("blue")}>Exam ready</span> : <span style={{ fontSize: 12 }}>No exam yet</span>}
        </div>
      </nav>
      <main style={styles.main}>
        {tab === "instructor"
          ? <InstructorView exam={exam} setExam={setExam} liveSession={liveSession} setLiveSession={setLiveSession} />
          : <StudentView exam={exam} liveSession={liveSession} setLiveSession={setLiveSession} />
        }
      </main>
    </div>
  );
}
