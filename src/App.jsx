import React, { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "novel-completion-app-v6";

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function bytesToKB(bytes) {
  return (bytes / 1024).toFixed(2);
}

function getTextBytes(text) {
  return new Blob([text || ""]).size;
}

function getWordCount(text) {
  const t = (text || "").trim();
  return t ? t.split(/\s+/).length : 0;
}

function getCharCount(text) {
  return (text || "").length;
}

function runBasicProofread(text) {
  const content = text || "";
  const issues = [];
  if (!content.trim()) {
    issues.push("본문이 비어 있어. 먼저 내용을 입력해.");
    return issues;
  }
  if (/\s{2,}/.test(content)) issues.push("연속 공백이 있어. 두 칸 이상 띄어쓴 부분을 점검해.");
  if (/\.\.\./.test(content)) issues.push("마침표 3개(...) 사용이 있어. 의도된 연출인지 확인해.");
  if (/!!+/.test(content) || /\?\?+/.test(content)) issues.push("느낌표나 물음표를 과도하게 반복한 부분이 있어.");
  if (/([가-힣A-Za-z0-9])\1\1\1+/.test(content)) issues.push("같은 글자가 과도하게 반복된 부분이 있어. 오타인지 확인해.");
  if (/\n{3,}/.test(content)) issues.push("빈 줄이 너무 많이 연속된 구간이 있어.");
  if (!/[.!?。！？\n]$/.test(content.trim())) issues.push("마지막 문장이 애매하게 끝났을 수 있어. 종결 표현을 확인해.");
  if ((content.match(/"/g) || []).length % 2 !== 0) issues.push('쌍따옴표 개수가 홀수야. 따옴표가 하나 빠졌을 수 있어.');
  if ((content.match(/'/g) || []).length % 2 !== 0) issues.push("작은따옴표 개수가 홀수야. 따옴표 짝을 확인해.");
  const lines = content.split("\n");
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1].trim();
    const cur = lines[i].trim();
    if (prev && cur && prev === cur) {
      issues.push("같은 문장이 연속으로 반복된 줄이 있어. 중복 입력 가능성을 확인해.");
      break;
    }
  }
  if (issues.length === 0) issues.push("눈에 띄는 기초 오타 패턴은 크지 않아 보여. 그래도 문맥 검수는 직접 해봐.");
  return issues;
}

function defaultProject(id = uid(), title = "내 작품") {
  return {
    id,
    title,
    genre: "현대 판타지",
    themeColor: "#1d4ed8",
    coverEmoji: "📘",
    oneLine: "한 줄 설명을 입력해.",
    coreQuestion: "주인공은 무엇을 이루고 무엇을 막아야 하는가?",
    readerPleasure: "독자가 이 작품에서 얻는 핵심 쾌감",
    endingLine: "결말 한 줄",
    totalEpisodesGoal: 60,
    currentPart: "도입",
    progressNote: "현재 어디까지 왔는지 적어둬.",
    wordLog: [],
    savedDrafts: [],
    backlog: [
      { id: uid(), text: "주인공의 최종 목표를 더 명확하게 정리", done: false },
      { id: uid(), text: "1부 핵심 갈등 3개 확정", done: false },
    ],
    characters: [
      {
        id: uid(),
        name: "주인공",
        role: "주인공",
        desire: "지금 가장 원하는 것",
        hiddenDesire: "겉으론 말하지 않는 진짜 욕망",
        fear: "가장 두려운 것",
        flaw: "약점",
        changeBefore: "변화 전",
        changeAfter: "변화 후",
        relationConflict: "누구와 어떻게 충돌하는가",
        storyFunction: "이 인물이 서사에서 맡는 기능",
        imageData: "",
      },
    ],
    relationships: [
      {
        id: uid(),
        from: "주인공",
        to: "라이벌",
        relationType: "경쟁",
        tension: "열등감과 존경이 섞인 관계",
        storyImpact: "결정적 순간 선택을 왜곡시킴",
      },
    ],
    arcs: [
      {
        id: uid(),
        title: "1부 도입",
        goal: "주인공과 핵심 문제를 독자에게 각인",
        conflict: "도입부 핵심 갈등",
        result: "1부가 끝날 때 바뀌는 것",
        status: "진행 전",
        timelineOrder: 1,
      },
    ],
    events: [
      {
        id: uid(),
        title: "사건 1",
        cause: "왜 이 사건이 일어나는가",
        result: "이 사건 뒤에 무엇이 바뀌는가",
        affectedCharacter: "누가 가장 크게 영향을 받는가",
        nextNeed: "그래서 다음에 반드시 필요한 사건은?",
        linkedCoreQuestion: "중심 질문과 어떻게 연결되는가",
        timelineOrder: 1,
      },
    ],
    episodes: [
      {
        id: uid(),
        number: 1,
        title: "1화",
        goal: "이번 화의 목표",
        conflict: "이번 화의 갈등",
        turn: "화 중반 꺾이는 지점",
        endingHook: "다음 화를 누르게 하는 마지막 질문",
        result: "이 화 끝에서 바뀌는 것",
        prevProblem: "이전 화에서 이어받은 문제",
        solvedProblem: "이번 화에서 해결되는 문제",
        newProblem: "이번 화에서 새로 생긴 문제",
        nextForce: "다음 화가 반드시 필요한 이유",
        emotionLine: "이번 화의 주인공 감정 핵심",
        status: "기획 중",
        scheduleDate: today(),
      },
    ],
    scenes: [
      {
        id: uid(),
        episodeNumber: 1,
        title: "장면 1",
        purpose: "이 장면의 기능",
        purposeTag: "갈등 심화",
        conflict: "장면 갈등",
        outcome: "장면 결과",
        nextLink: "다음 장면으로 넘어가는 이유",
      },
    ],
    foreshadows: [
      {
        id: uid(),
        text: "떡밥 예시",
        plantedAt: "1화",
        payoffAt: "미정",
        status: "미회수",
      },
    ],
    endingChecklist: [
      { id: uid(), text: "주인공의 초기 결핍이 해결되었는가", done: false },
      { id: uid(), text: "중심 질문에 답했는가", done: false },
      { id: uid(), text: "핵심 떡밥을 회수했는가", done: false },
      { id: uid(), text: "라이벌/악역 서사가 닫혔는가", done: false },
      { id: uid(), text: "독자가 기다린 보상이 나왔는가", done: false },
    ],
    draft: "",
  };
}

function defaultState() {
  const project = defaultProject();
  return { activeProjectId: project.id, projects: [project] };
}

function normalizeProject(p) {
  const base = defaultProject(p?.id || uid(), p?.title || "내 작품");
  return {
    ...base,
    ...p,
    backlog: Array.isArray(p?.backlog) ? p.backlog : base.backlog,
    characters: Array.isArray(p?.characters) ? p.characters.map((c) => ({ imageData: "", ...c })) : base.characters,
    relationships: Array.isArray(p?.relationships) ? p.relationships : base.relationships,
    arcs: Array.isArray(p?.arcs) ? p.arcs : base.arcs,
    events: Array.isArray(p?.events) ? p.events : base.events,
    episodes: Array.isArray(p?.episodes) ? p.episodes.map((e) => ({ scheduleDate: "", ...e })) : base.episodes,
    scenes: Array.isArray(p?.scenes) ? p.scenes : base.scenes,
    foreshadows: Array.isArray(p?.foreshadows) ? p.foreshadows : base.foreshadows,
    endingChecklist: Array.isArray(p?.endingChecklist) ? p.endingChecklist : base.endingChecklist,
    wordLog: Array.isArray(p?.wordLog) ? p.wordLog : base.wordLog,
    savedDrafts: Array.isArray(p?.savedDrafts) ? p.savedDrafts : base.savedDrafts,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const projects = Array.isArray(parsed.projects) && parsed.projects.length ? parsed.projects.map(normalizeProject) : defaultState().projects;
    return { activeProjectId: parsed.activeProjectId || projects[0].id, projects };
  } catch {
    return defaultState();
  }
}

function useWindowWidth() {
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1280);
  useEffect(() => {
    const handler = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return width;
}

function cardStyle() {
  return { background: "white", border: "1px solid #e2e8f0", borderRadius: 24, boxShadow: "0 10px 30px rgba(15,23,42,0.06)" };
}
function labelStyle() {
  return { display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 };
}
function inputStyle(multiline = false) {
  return { width: "100%", boxSizing: "border-box", borderRadius: 14, border: "1px solid #cbd5e1", padding: "12px 14px", fontSize: 14, minHeight: multiline ? 96 : undefined, resize: multiline ? "vertical" : undefined, background: "#fff", color: "#0f172a" };
}
function buttonStyle(kind = "dark") {
  const map = {
    dark: { background: "#0f172a", color: "#fff", border: "none" },
    light: { background: "#f8fafc", color: "#0f172a", border: "1px solid #cbd5e1" },
    green: { background: "#dcfce7", color: "#166534", border: "1px solid #86efac" },
    rose: { background: "#fff1f2", color: "#be123c", border: "1px solid #fecdd3" },
    amber: { background: "#fef3c7", color: "#92400e", border: "1px solid #fcd34d" },
  };
  return { ...map[kind], borderRadius: 14, padding: "10px 14px", fontWeight: 700, fontSize: 14, cursor: "pointer" };
}
function SectionCard({ title, sub, children, right }) {
  return (
    <section style={{ ...cardStyle(), padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 24 }}>{title}</h2>
          {sub ? <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>{sub}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}
function Metric({ title, value, sub }) {
  return <div style={{ ...cardStyle(), padding: 18 }}><div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>{title}</div><div style={{ marginTop: 8, fontSize: 28, fontWeight: 900 }}>{value}</div><div style={{ marginTop: 6, fontSize: 13, color: "#64748b" }}>{sub}</div></div>;
}
function Empty({ text }) { return <div style={{ border: "1px dashed #cbd5e1", borderRadius: 16, padding: 16, color: "#64748b", background: "#f8fafc" }}>{text}</div>; }
function statusPill(text) {
  const base = { display: "inline-block", padding: "6px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700 };
  if (["완료", "회수", "집필 완료"].includes(text)) return { ...base, background: "#dcfce7", color: "#166534" };
  if (["집필 중", "진행 중", "퇴고 중", "회수 예정"].includes(text)) return { ...base, background: "#fef3c7", color: "#92400e" };
  if (["막힘", "위험"].includes(text)) return { ...base, background: "#ffe4e6", color: "#be123c" };
  return { ...base, background: "#e2e8f0", color: "#334155" };
}
function WarningItem({ title, text, bad }) {
  return <div style={{ ...cardStyle(), padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", background: bad ? "#fff7ed" : "#f8fafc", gap: 12 }}><div><div style={{ fontWeight: 800 }}>{title}</div><div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>{text}</div></div><span style={statusPill(bad ? "위험" : "완료")}>{bad ? "체크 필요" : "정상"}</span></div>;
}
function Field({ label, children }) {
  return <label style={{ display: "block" }}><div style={labelStyle()}>{label}</div>{children}</label>;
}
function SectionMini({ title, children }) {
  return <div style={{ ...cardStyle(), padding: 14 }}><div style={{ fontWeight: 900, marginBottom: 10 }}>{title}</div>{children}</div>;
}

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}
function downloadText(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}
function buildAIReviewPrompt(project, area) {
  const episode = [...project.episodes].sort((a, b) => Number(a.number) - Number(b.number)).find((e) => e.status !== "완료") || project.episodes[0];
  const lines = [
    `작품명: ${project.title}`,
    `장르: ${project.genre}`,
    `한 줄 소개: ${project.oneLine}`,
    `중심 질문: ${project.coreQuestion}`,
    `결말 한 줄: ${project.endingLine}`,
    `독자 핵심 쾌감: ${project.readerPleasure}`,
    `현재 위치: ${project.currentPart}`,
    `진행 메모: ${project.progressNote}`,
    `현재 주력 회차: ${episode ? `${episode.number}화 ${episode.title}` : "없음"}`,
    `회차 목표: ${episode?.goal || ""}`,
    `회차 갈등: ${episode?.conflict || ""}`,
    `회차 후킹: ${episode?.endingHook || ""}`,
  ];
  const tasks = {
    diagnosis: "이 작품이 지금 막히는 이유를 5개로 진단하고 우선순위를 매겨줘.",
    nextEvent: "현재 사건 흐름을 보고 다음에 자연스럽게 이어질 사건 3개를 제안해줘.",
    motivation: "주요 인물의 행동 동기가 약한 부분을 찾아주고 보완안을 제안해줘.",
    hook: "현재 주력 회차의 마지막 후킹을 강화할 아이디어 5개를 제안해줘.",
  };
  return `${lines.join("\n")}\n\n요청: ${tasks[area] || tasks.diagnosis}`;
}

function App() {
  const [state, setState] = useState(loadState);
  const [tab, setTab] = useState("dashboard");
  const [aiPrompt, setAiPrompt] = useState("");
  const [timelineMode, setTimelineMode] = useState("arcs");
  const importInputRef = useRef(null);
  const width = useWindowWidth();
  const isMobile = width < 900;

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }, [state]);

  const activeProject = state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0];
  const setActiveProject = (id) => setState((prev) => ({ ...prev, activeProjectId: id }));
  const updateProject = (patch) => setState((prev) => ({ ...prev, projects: prev.projects.map((p) => (p.id === prev.activeProjectId ? { ...p, ...patch } : p)) }));
  const updateList = (key, updater) => setState((prev) => ({ ...prev, projects: prev.projects.map((p) => p.id === prev.activeProjectId ? { ...p, [key]: typeof updater === "function" ? updater(p[key]) : updater } : p) }));
  const addItem = (key, template) => updateList(key, (list) => [{ id: uid(), ...template }, ...list]);
  const removeItem = (key, id) => updateList(key, (list) => list.filter((item) => item.id !== id));
  const patchItem = (key, id, patch) => updateList(key, (list) => list.map((item) => item.id === id ? { ...item, ...patch } : item));
  const moveItem = (key, id, direction) => updateList(key, (list) => {
    const index = list.findIndex((item) => item.id === id);
    if (index === -1) return list;
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= list.length) return list;
    const newList = [...list]; const [picked] = newList.splice(index, 1); newList.splice(target, 0, picked); return newList;
  });
  const createProject = () => {
    const p = defaultProject(uid(), `새 작품 ${state.projects.length + 1}`);
    setState((prev) => ({ ...prev, activeProjectId: p.id, projects: [...prev.projects, p] }));
  };

  const completedEpisodes = activeProject.episodes.filter((e) => e.status === "완료").length;
  const unresolvedForeshadows = activeProject.foreshadows.filter((f) => f.status !== "회수").length;
  const unresolvedBacklog = activeProject.backlog.filter((b) => !b.done).length;
  const completionRate = activeProject.totalEpisodesGoal ? Math.min(100, Math.round((completedEpisodes / Number(activeProject.totalEpisodesGoal || 1)) * 100)) : 0;
  const nextEpisode = useMemo(() => {
    const ordered = [...activeProject.episodes].sort((a, b) => Number(a.number) - Number(b.number));
    return ordered.find((e) => e.status !== "완료") || ordered[ordered.length - 1];
  }, [activeProject.episodes]);
  const linkedEventsWeak = activeProject.events.filter((e) => !e.nextNeed || !e.result || !e.cause).length;
  const emptyCharacterMotives = activeProject.characters.filter((c) => !c.desire || !c.fear || !c.storyFunction).length;
  const weakEpisodeLinks = activeProject.episodes.filter((e) => !e.prevProblem || !e.newProblem || !e.nextForce).length;
  const sceneTagStats = useMemo(() => {
    const map = {};
    activeProject.scenes.forEach((s) => { map[s.purposeTag || "미분류"] = (map[s.purposeTag || "미분류"] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [activeProject.scenes]);
  const progressStatusCounts = useMemo(() => {
    const map = {}; activeProject.episodes.forEach((e) => { map[e.status] = (map[e.status] || 0) + 1; }); return map;
  }, [activeProject.episodes]);
  const emotionTimeline = useMemo(() => [...activeProject.episodes].sort((a, b) => Number(a.number) - Number(b.number)).map((e) => ({ number: e.number, title: e.title, emotion: e.emotionLine, status: e.status })), [activeProject.episodes]);
  const timelineItems = useMemo(() => {
    if (timelineMode === "events") return [...activeProject.events].sort((a, b) => Number(a.timelineOrder || 0) - Number(b.timelineOrder || 0)).map((e, idx) => ({ id: e.id, title: e.title, sub: e.result || "결과 미입력", index: idx + 1 }));
    return [...activeProject.arcs].sort((a, b) => Number(a.timelineOrder || 0) - Number(b.timelineOrder || 0)).map((a, idx) => ({ id: a.id, title: a.title, sub: a.result || "결과 미입력", index: idx + 1 }));
  }, [activeProject.events, activeProject.arcs, timelineMode]);
  const wordCount = useMemo(() => getWordCount(activeProject.draft), [activeProject.draft]);
  const charCount = useMemo(() => getCharCount(activeProject.draft), [activeProject.draft]);
  const byteCount = useMemo(() => getTextBytes(activeProject.draft), [activeProject.draft]);
  const kbCount = useMemo(() => bytesToKB(byteCount), [byteCount]);
  const proofreadIssues = useMemo(() => runBasicProofread(activeProject.draft), [activeProject.draft]);
  const episodesByDate = useMemo(() => {
    const map = {};
    activeProject.episodes.forEach((ep) => {
      const key = ep.scheduleDate || "미정";
      if (!map[key]) map[key] = [];
      map[key].push(ep);
    });
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [activeProject.episodes]);
  const automaticAdvice = useMemo(() => {
    const items = [];
    if (!activeProject.coreQuestion) items.push("중심 질문이 비어 있어. 작품 설계 탭부터 채워야 해.");
    if (!activeProject.endingLine) items.push("결말 한 줄이 비어 있어. 결말을 먼저 고정해야 중간이 덜 흔들려.");
    if (linkedEventsWeak > 0) items.push(`사건 인과가 약한 항목이 ${linkedEventsWeak}개 있어. 사건 보드를 먼저 보완해.`);
    if (weakEpisodeLinks > 0) items.push(`회차 간 연결이 약한 항목이 ${weakEpisodeLinks}개 있어. 회차 연결 항목을 채워.`);
    if (emptyCharacterMotives > 0) items.push(`행동 동기가 빈 인물이 ${emptyCharacterMotives}명 있어. 캐릭터 동기를 채워.`);
    if (unresolvedForeshadows > 5) items.push(`미회수 떡밥이 ${unresolvedForeshadows}개야. 회수 우선순위를 정해.`);
    if (!nextEpisode?.goal) items.push("다음에 써야 할 화의 목표가 비어 있어. 회차 목표부터 적어.");
    if (activeProject.relationships.length < 2) items.push("인물 관계도가 빈약해. 핵심 관계 3개는 정리해두는 게 좋아.");
    if (sceneTagStats.length <= 1 && activeProject.scenes.length > 3) items.push("장면 기능 태그가 한쪽으로 쏠려 있어. 장면 균형을 봐야 해.");
    return items.length ? items : ["지금 구조는 비교적 안정적이야. 다음 화 집필이나 장면 목적 정리로 넘어가도 돼."];
  }, [activeProject, linkedEventsWeak, weakEpisodeLinks, emptyCharacterMotives, unresolvedForeshadows, nextEpisode, sceneTagStats]);

  const exportProjectSummary = () => {
    const text = [
      `작품명: ${activeProject.title}`,
      `장르: ${activeProject.genre}`,
      `한 줄 소개: ${activeProject.oneLine}`,
      `중심 질문: ${activeProject.coreQuestion}`,
      `결말 한 줄: ${activeProject.endingLine}`,
      `독자 핵심 쾌감: ${activeProject.readerPleasure}`,
      "",
      "[저장된 원고]",
      ...[...activeProject.savedDrafts].sort((a, b) => Number(a.number) - Number(b.number)).map((d) => `- ${d.number}화 / ${d.chars}자 / ${bytesToKB(d.bytes)} KB / ${d.date}`),
      "",
      activeProject.draft || "",
    ].join("\n");
    downloadText(`${activeProject.title}-summary.txt`, text);
  };
  const importJson = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (parsed.projects) {
          const projects = parsed.projects.map(normalizeProject);
          setState({ activeProjectId: parsed.activeProjectId || projects[0].id, projects });
        } else if (parsed.title) {
          const project = normalizeProject(parsed);
          setState((prev) => ({ ...prev, activeProjectId: project.id, projects: [...prev.projects, project] }));
        } else alert("올바른 JSON 형식이 아니야.");
      } catch {
        alert("JSON 불러오기에 실패했어.");
      }
    };
    reader.readAsText(file);
  };
  const saveWordSnapshot = () => updateList("wordLog", (list) => [{ id: uid(), date: today(), words: wordCount, chars: charCount, bytes: byteCount, kb: kbCount }, ...list]);
  const deleteWordSnapshot = (id) => updateList("wordLog", (list) => list.filter((item) => item.id !== id));
  const clearWordSnapshots = () => updateList("wordLog", []);
  const saveCurrentDraftAsEpisode = () => {
    const draftText = activeProject.draft || "";
    const episodeNumber = nextEpisode?.number || activeProject.savedDrafts.length + 1;
    if (!draftText.trim()) return alert("저장할 원고 내용이 없어.");
    const existing = activeProject.savedDrafts.find((d) => Number(d.number) === Number(episodeNumber));
    const entry = { id: existing?.id || uid(), number: episodeNumber, title: nextEpisode?.title || `${episodeNumber}화`, date: today(), content: draftText, chars: charCount, bytes: byteCount, proofread: proofreadIssues };
    updateList("savedDrafts", (list) => {
      const without = list.filter((d) => Number(d.number) !== Number(episodeNumber));
      return [...without, entry].sort((a, b) => Number(a.number) - Number(b.number));
    });
  };
  const loadSavedDraft = (draft) => updateProject({ draft: draft.content || "" });
  const deleteSavedDraft = (id) => updateList("savedDrafts", (list) => list.filter((d) => d.id !== id));
  const handleCharacterImage = (id, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => patchItem("characters", id, { imageData: String(reader.result || "") });
    reader.readAsDataURL(file);
  };

  const projectAccent = activeProject.themeColor || "#1d4ed8";
  const mainColumns = isMobile ? "1fr" : "320px 1fr";
  const heroColumns = isMobile ? "1fr" : "380px 1fr";

  return (
    <div style={{ minHeight: "100vh", background: `linear-gradient(180deg,#f8fafc 0%,${projectAccent}12 100%)`, color: "#0f172a", padding: isMobile ? 12 : 20, fontFamily: "Pretendard, Arial, sans-serif" }}>
      <div style={{ maxWidth: 1580, margin: "0 auto" }}>
        <div style={{ ...cardStyle(), padding: isMobile ? 16 : 24, marginBottom: 20, background: `linear-gradient(135deg,#0f172a 0%,${projectAccent} 180%)`, color: "white" }}>
          <div style={{ fontSize: 13, color: "#cbd5e1", fontWeight: 700 }}>아판타시아 작가를 위한 완결 보조 앱</div>
          <h1 style={{ margin: "10px 0 8px", fontSize: isMobile ? 28 : 40, lineHeight: 1.05 }}>{activeProject.coverEmoji} 완결까지 가는 소설 설계실</h1>
          <p style={{ margin: 0, color: "#cbd5e1", fontSize: isMobile ? 13 : 15 }}>기존 강한 기능을 유지한 채 모바일 레이아웃, 캐릭터 이미지, 회차 캘린더를 추가한 버전</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: mainColumns, gap: 20 }}>
          <aside style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SectionCard title="작품 선택" sub="지금 작업 중인 작품">
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {state.projects.map((p) => (
                  <button key={p.id} onClick={() => setActiveProject(p.id)} style={{ ...buttonStyle(state.activeProjectId === p.id ? "dark" : "light"), textAlign: "left", width: "100%" }}>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>{p.coverEmoji} {p.title}</div>
                    <div style={{ fontSize: 12, opacity: state.activeProjectId === p.id ? 0.85 : 0.7, marginTop: 4 }}>{p.genre}</div>
                  </button>
                ))}
                <button onClick={createProject} style={{ ...buttonStyle("green"), width: "100%" }}>+ 새 작품 추가</button>
              </div>
            </SectionCard>

            <SectionCard title="작업 모드" sub="지금 필요한 화면으로 이동">
              <div style={{ display: "grid", gap: 8 }}>
                {[["dashboard","대시보드"],["core","작품 설계"],["characters","캐릭터"],["story","스토리보드"],["episodes","회차 설계"],["draft","집필실"]].map(([key,label]) => (
                  <button key={key} onClick={() => setTab(key)} style={{ ...buttonStyle(tab === key ? "dark" : "light"), width: "100%", textAlign: "left" }}>{label}</button>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="백업 / 내보내기" sub="데이터 보존과 외부 활용">
              <div style={{ display: "grid", gap: 10 }}>
                <button onClick={() => downloadJson(`${activeProject.title}-project.json`, activeProject)} style={buttonStyle("light")}>현재 작품 JSON 저장</button>
                <button onClick={() => downloadJson(`novel-app-backup-${today()}.json`, state)} style={buttonStyle("light")}>전체 앱 백업 저장</button>
                <button onClick={exportProjectSummary} style={buttonStyle("light")}>작품 요약 TXT 저장</button>
                <button onClick={() => importInputRef.current?.click()} style={buttonStyle("green")}>JSON 불러오기</button>
                <input ref={importInputRef} type="file" accept="application/json" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
              </div>
            </SectionCard>
          </aside>

          <main style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {tab === "dashboard" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(5, minmax(0,1fr))", gap: 14 }}>
                  <Metric title="예상 총 화수" value={`${activeProject.totalEpisodesGoal}화`} sub="작품 전체 목표 길이" />
                  <Metric title="완료한 회차" value={`${completedEpisodes}화`} sub={`진행률 ${completionRate}%`} />
                  <Metric title="미회수 떡밥" value={`${unresolvedForeshadows}개`} sub="회수 계획이 필요한 요소" />
                  <Metric title="현재 원고 글자수" value={`${charCount}자`} sub={`${kbCount} KB`} />
                  <Metric title="막힌 가능성" value={`${automaticAdvice.length}개`} sub="자동 진단 항목 수" />
                </div>

                <SectionCard title="자동 진단" sub="지금 왜 막히는지 먼저 보여주는 편집자 모드">
                  <div style={{ display: "grid", gap: 10 }}>
                    {automaticAdvice.map((text, idx) => <WarningItem key={idx} title={`진단 ${idx + 1}`} text={text} bad={true} />)}
                  </div>
                </SectionCard>

                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.05fr 0.95fr", gap: 20 }}>
                  <SectionCard title="오늘 해야 할 일" sub="자유롭게 떠올리기보다 다음 액션을 좁혀줌">
                    <div style={{ display: "grid", gap: 10 }}>
                      {activeProject.backlog.length === 0 ? <Empty text="할 일이 없어. 새 체크 항목을 추가해." /> : activeProject.backlog.map((item) => (
                        <div key={item.id} style={{ ...cardStyle(), padding: 14, display: "flex", gap: 12, alignItems: "center" }}>
                          <input type="checkbox" checked={item.done} onChange={(e) => patchItem("backlog", item.id, { done: e.target.checked })} />
                          <input value={item.text} onChange={(e) => patchItem("backlog", item.id, { text: e.target.value })} style={{ ...inputStyle(), marginTop: 0 }} />
                          <button onClick={() => removeItem("backlog", item.id)} style={buttonStyle("rose")}>삭제</button>
                        </div>
                      ))}
                      <button onClick={() => addItem("backlog", { text: "새 작업", done: false })} style={{ ...buttonStyle("light"), width: "fit-content" }}>+ 할 일 추가</button>
                    </div>
                  </SectionCard>

                  <SectionCard title="다음에 써야 할 화" sub="가장 먼저 밀어야 할 회차">
                    {nextEpisode ? (
                      <div style={{ ...cardStyle(), padding: 16 }}>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
                          <span style={statusPill(nextEpisode.status)}>{nextEpisode.status}</span>
                          <span style={{ color: "#64748b", fontSize: 13 }}>{nextEpisode.number}화</span>
                          <span style={{ ...statusPill("진행 중"), background: `${projectAccent}20`, color: projectAccent }}>감정: {nextEpisode.emotionLine || "미입력"}</span>
                        </div>
                        <div style={{ fontSize: 22, fontWeight: 900 }}>{nextEpisode.title}</div>
                        <div style={{ marginTop: 12, color: "#475569", lineHeight: 1.7 }}>
                          <div><strong>목표:</strong> {nextEpisode.goal || "-"}</div>
                          <div><strong>갈등:</strong> {nextEpisode.conflict || "-"}</div>
                          <div><strong>후킹:</strong> {nextEpisode.endingHook || "-"}</div>
                          <div><strong>이전 문제:</strong> {nextEpisode.prevProblem || "-"}</div>
                          <div><strong>새 문제:</strong> {nextEpisode.newProblem || "-"}</div>
                        </div>
                      </div>
                    ) : <Empty text="회차가 없어. 회차 설계 탭에서 추가해." />}
                  </SectionCard>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 20 }}>
                  <SectionCard title="구조 경고" sub="완결을 막는 약한 부분 점검">
                    <div style={{ display: "grid", gap: 10 }}>
                      <WarningItem title="중심 질문" text={activeProject.coreQuestion ? "설정됨" : "비어 있음"} bad={!activeProject.coreQuestion} />
                      <WarningItem title="결말 한 줄" text={activeProject.endingLine ? "설정됨" : "비어 있음"} bad={!activeProject.endingLine} />
                      <WarningItem title="약한 사건 연결" text={`${linkedEventsWeak}개`} bad={linkedEventsWeak > 0} />
                      <WarningItem title="동기 부족 인물" text={`${emptyCharacterMotives}명`} bad={emptyCharacterMotives > 0} />
                      <WarningItem title="회차 연결 약함" text={`${weakEpisodeLinks}화`} bad={weakEpisodeLinks > 0} />
                    </div>
                  </SectionCard>

                  <SectionCard title="집필 현황 + 감정선" sub="어디가 병목인지와 감정 흐름을 함께 확인">
                    <div style={{ display: "grid", gap: 10 }}>
                      {Object.keys(progressStatusCounts).length === 0 ? <Empty text="회차 상태가 없어." /> : Object.entries(progressStatusCounts).map(([status, count]) => (
                        <div key={status} style={{ ...cardStyle(), padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={statusPill(status)}>{status}</span>
                          <strong>{count}화</strong>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
                      {emotionTimeline.slice(0, 6).map((e) => (
                        <div key={e.number} style={{ ...cardStyle(), padding: 12, background: "#f8fafc", display: "flex", justifyContent: "space-between", gap: 12 }}>
                          <div><strong>{e.number}화</strong> {e.title}</div>
                          <div style={{ color: "#64748b" }}>{e.emotion || "감정선 미입력"}</div>
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                </div>
              </>
            )}

            {tab === "core" && (
              <SectionCard title="작품 설계" sub="이 작품의 북극성을 고정하는 공간">
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16 }}>
                  <Field label="작품명"><input value={activeProject.title} onChange={(e) => updateProject({ title: e.target.value })} style={inputStyle()} /></Field>
                  <Field label="장르"><input value={activeProject.genre} onChange={(e) => updateProject({ genre: e.target.value })} style={inputStyle()} /></Field>
                  <Field label="테마 색상"><input type="color" value={activeProject.themeColor} onChange={(e) => updateProject({ themeColor: e.target.value })} style={{ ...inputStyle(), height: 48, padding: 6 }} /></Field>
                  <Field label="표지 이모지"><input value={activeProject.coverEmoji} onChange={(e) => updateProject({ coverEmoji: e.target.value })} style={inputStyle()} /></Field>
                  <Field label="한 줄 소개"><textarea value={activeProject.oneLine} onChange={(e) => updateProject({ oneLine: e.target.value })} style={inputStyle(true)} /></Field>
                  <Field label="독자에게 주는 핵심 쾌감"><textarea value={activeProject.readerPleasure} onChange={(e) => updateProject({ readerPleasure: e.target.value })} style={inputStyle(true)} /></Field>
                  <Field label="중심 질문"><textarea value={activeProject.coreQuestion} onChange={(e) => updateProject({ coreQuestion: e.target.value })} style={inputStyle(true)} /></Field>
                  <Field label="결말 한 줄"><textarea value={activeProject.endingLine} onChange={(e) => updateProject({ endingLine: e.target.value })} style={inputStyle(true)} /></Field>
                  <Field label="목표 화수"><input type="number" value={activeProject.totalEpisodesGoal} onChange={(e) => updateProject({ totalEpisodesGoal: Number(e.target.value || 0) })} style={inputStyle()} /></Field>
                  <Field label="현재 위치"><input value={activeProject.currentPart} onChange={(e) => updateProject({ currentPart: e.target.value })} style={inputStyle()} /></Field>
                </div>
                <div style={{ marginTop: 16 }}>
                  <Field label="진행 상황 메모"><textarea value={activeProject.progressNote} onChange={(e) => updateProject({ progressNote: e.target.value })} style={inputStyle(true)} /></Field>
                </div>
              </SectionCard>
            )}

            {tab === "characters" && (
              <>
                <SectionCard title="캐릭터 엔진" sub="외모보다 행동 논리를 관리하는 공간" right={<button onClick={() => addItem("characters", { name: "새 인물", role: "역할", desire: "", hiddenDesire: "", fear: "", flaw: "", changeBefore: "", changeAfter: "", relationConflict: "", storyFunction: "", imageData: "" })} style={buttonStyle("green")}>+ 인물 추가</button>}>
                  <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                    {activeProject.characters.length === 0 ? <Empty text="인물이 없어. 먼저 주인공부터 넣어." /> : activeProject.characters.map((c) => (
                      <div key={c.id} style={{ ...cardStyle(), padding: 16 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 12 }}>
                          <div style={{ fontWeight: 900, fontSize: 20 }}>{c.name || "이름 없는 인물"}</div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button onClick={() => moveItem("characters", c.id, "up")} style={buttonStyle("light")}>↑</button>
                            <button onClick={() => moveItem("characters", c.id, "down")} style={buttonStyle("light")}>↓</button>
                            <button onClick={() => removeItem("characters", c.id)} style={buttonStyle("rose")}>삭제</button>
                          </div>
                        </div>
                        {c.imageData ? (
                          <img src={c.imageData} alt={c.name || "character"} style={{ width: "100%", maxHeight: 280, objectFit: "contain", borderRadius: 16, border: "1px solid #e2e8f0", background: "#f8fafc", marginBottom: 12 }} />
                        ) : null}
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }}>
                          <Field label="이름"><input value={c.name} onChange={(e) => patchItem("characters", c.id, { name: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="역할"><input value={c.role} onChange={(e) => patchItem("characters", c.id, { role: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="캐릭터 이미지 업로드"><input type="file" accept="image/*" onChange={(e) => handleCharacterImage(c.id, e.target.files?.[0])} style={inputStyle()} /></Field>
                          <Field label="현재 욕망"><textarea value={c.desire} onChange={(e) => patchItem("characters", c.id, { desire: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="숨긴 욕망"><textarea value={c.hiddenDesire} onChange={(e) => patchItem("characters", c.id, { hiddenDesire: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="두려움"><textarea value={c.fear} onChange={(e) => patchItem("characters", c.id, { fear: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="약점"><textarea value={c.flaw} onChange={(e) => patchItem("characters", c.id, { flaw: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="변화 전"><textarea value={c.changeBefore} onChange={(e) => patchItem("characters", c.id, { changeBefore: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="변화 후"><textarea value={c.changeAfter} onChange={(e) => patchItem("characters", c.id, { changeAfter: e.target.value })} style={inputStyle(true)} /></Field>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12, marginTop: 12 }}>
                          <Field label="관계 충돌"><textarea value={c.relationConflict} onChange={(e) => patchItem("characters", c.id, { relationConflict: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="서사 기능"><textarea value={c.storyFunction} onChange={(e) => patchItem("characters", c.id, { storyFunction: e.target.value })} style={inputStyle(true)} /></Field>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard title="인물 관계도" sub="인물과 인물 사이 전류를 보이게 만드는 공간" right={<button onClick={() => addItem("relationships", { from: "주인공", to: "상대", relationType: "관계", tension: "", storyImpact: "" })} style={buttonStyle("green")}>+ 관계 추가</button>}>
                  <div style={{ display: "grid", gap: 12 }}>
                    {activeProject.relationships.length === 0 ? <Empty text="관계도가 없어." /> : activeProject.relationships.map((r) => (
                      <div key={r.id} style={{ ...cardStyle(), padding: 14 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10 }}>
                          <div style={{ fontWeight: 900 }}>{r.from} → {r.to}</div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button onClick={() => moveItem("relationships", r.id, "up")} style={buttonStyle("light")}>↑</button>
                            <button onClick={() => moveItem("relationships", r.id, "down")} style={buttonStyle("light")}>↓</button>
                            <button onClick={() => removeItem("relationships", r.id)} style={buttonStyle("rose")}>삭제</button>
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr 140px", gap: 12 }}>
                          <Field label="출발 인물"><input value={r.from} onChange={(e) => patchItem("relationships", r.id, { from: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="대상 인물"><input value={r.to} onChange={(e) => patchItem("relationships", r.id, { to: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="관계 유형"><input value={r.relationType} onChange={(e) => patchItem("relationships", r.id, { relationType: e.target.value })} style={inputStyle()} /></Field>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12, marginTop: 12 }}>
                          <Field label="긴장/충돌"><textarea value={r.tension} onChange={(e) => patchItem("relationships", r.id, { tension: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="서사 영향"><textarea value={r.storyImpact} onChange={(e) => patchItem("relationships", r.id, { storyImpact: e.target.value })} style={inputStyle(true)} /></Field>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </>
            )}

            {tab === "story" && (
              <>
                <SectionCard title="타임라인 뷰" sub="아크/사건 순서를 한 줄로 보는 시각 보드" right={<div style={{ display: "flex", gap: 8 }}><button onClick={() => setTimelineMode("arcs")} style={buttonStyle(timelineMode === "arcs" ? "dark" : "light")}>아크</button><button onClick={() => setTimelineMode("events")} style={buttonStyle(timelineMode === "events" ? "dark" : "light")}>사건</button></div>}>
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(timelineItems.length, 1)}, minmax(${isMobile ? 180 : 220}px,1fr))`, gap: 12, overflowX: "auto", paddingBottom: 6 }}>
                    {timelineItems.length === 0 ? <Empty text="타임라인 항목이 없어." /> : timelineItems.map((item) => (
                      <div key={item.id} style={{ ...cardStyle(), padding: 14, minWidth: isMobile ? 180 : 220, borderTop: `6px solid ${projectAccent}` }}>
                        <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>#{item.index}</div>
                        <div style={{ fontWeight: 900, marginTop: 8 }}>{item.title}</div>
                        <div style={{ color: "#475569", marginTop: 8, lineHeight: 1.6, fontSize: 14 }}>{item.sub}</div>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 20 }}>
                  <SectionCard title="아크 보드" sub="파트 단위 목표와 결과" right={<button onClick={() => addItem("arcs", { title: "새 아크", goal: "", conflict: "", result: "", status: "진행 전", timelineOrder: activeProject.arcs.length + 1 })} style={buttonStyle("green")}>+ 아크 추가</button>}>
                    <div style={{ display: "grid", gap: 12 }}>
                      {activeProject.arcs.map((a) => (
                        <div key={a.id} style={{ ...cardStyle(), padding: 14 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10 }}>
                            <span style={statusPill(a.status)}>{a.status}</span>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <button onClick={() => moveItem("arcs", a.id, "up")} style={buttonStyle("light")}>↑</button>
                              <button onClick={() => moveItem("arcs", a.id, "down")} style={buttonStyle("light")}>↓</button>
                              <button onClick={() => removeItem("arcs", a.id)} style={buttonStyle("rose")}>삭제</button>
                            </div>
                          </div>
                          <Field label="아크 제목"><input value={a.title} onChange={(e) => patchItem("arcs", a.id, { title: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="목표"><textarea value={a.goal} onChange={(e) => patchItem("arcs", a.id, { goal: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="핵심 갈등"><textarea value={a.conflict} onChange={(e) => patchItem("arcs", a.id, { conflict: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="결과"><textarea value={a.result} onChange={(e) => patchItem("arcs", a.id, { result: e.target.value })} style={inputStyle(true)} /></Field>
                          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 120px", gap: 12 }}>
                            <Field label="상태"><select value={a.status} onChange={(e) => patchItem("arcs", a.id, { status: e.target.value })} style={inputStyle()}><option>진행 전</option><option>진행 중</option><option>완료</option></select></Field>
                            <Field label="순서"><input type="number" value={a.timelineOrder || 0} onChange={(e) => patchItem("arcs", a.id, { timelineOrder: Number(e.target.value || 0) })} style={inputStyle()} /></Field>
                          </div>
                        </div>
                      ))}
                    </div>
                  </SectionCard>

                  <SectionCard title="인과 사건 보드" sub="사건 저장이 아니라 사건 사이 이유를 적는 공간" right={<button onClick={() => addItem("events", { title: "새 사건", cause: "", result: "", affectedCharacter: "", nextNeed: "", linkedCoreQuestion: "", timelineOrder: activeProject.events.length + 1 })} style={buttonStyle("green")}>+ 사건 추가</button>}>
                    <div style={{ display: "grid", gap: 12 }}>
                      {activeProject.events.map((ev) => (
                        <div key={ev.id} style={{ ...cardStyle(), padding: 14 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10 }}>
                            <div style={{ fontWeight: 900 }}>{ev.title}</div>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <button onClick={() => moveItem("events", ev.id, "up")} style={buttonStyle("light")}>↑</button>
                              <button onClick={() => moveItem("events", ev.id, "down")} style={buttonStyle("light")}>↓</button>
                              <button onClick={() => removeItem("events", ev.id)} style={buttonStyle("rose")}>삭제</button>
                            </div>
                          </div>
                          <Field label="사건 제목"><input value={ev.title} onChange={(e) => patchItem("events", ev.id, { title: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="왜 일어나는가"><textarea value={ev.cause} onChange={(e) => patchItem("events", ev.id, { cause: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="무엇이 바뀌는가"><textarea value={ev.result} onChange={(e) => patchItem("events", ev.id, { result: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="가장 영향 받는 인물"><input value={ev.affectedCharacter} onChange={(e) => patchItem("events", ev.id, { affectedCharacter: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="그래서 다음에 필요한 사건"><textarea value={ev.nextNeed} onChange={(e) => patchItem("events", ev.id, { nextNeed: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="중심 질문과 연결"><textarea value={ev.linkedCoreQuestion} onChange={(e) => patchItem("events", ev.id, { linkedCoreQuestion: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="순서"><input type="number" value={ev.timelineOrder || 0} onChange={(e) => patchItem("events", ev.id, { timelineOrder: Number(e.target.value || 0) })} style={inputStyle()} /></Field>
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                </div>
              </>
            )}

            {tab === "episodes" && (
              <>
                <SectionCard title="회차 설계" sub="웹소설의 화 단위 운영과 회차 연결 체크" right={<button onClick={() => addItem("episodes", { number: activeProject.episodes.length + 1, title: `${activeProject.episodes.length + 1}화`, goal: "", conflict: "", turn: "", endingHook: "", result: "", prevProblem: "", solvedProblem: "", newProblem: "", nextForce: "", emotionLine: "", status: "기획 중", scheduleDate: today() })} style={buttonStyle("green")}>+ 회차 추가</button>}>
                  <div style={{ display: "grid", gap: 12 }}>
                    {[...activeProject.episodes].sort((a, b) => Number(a.number) - Number(b.number)).map((ep) => (
                      <div key={ep.id} style={{ ...cardStyle(), padding: 16 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            <span style={statusPill(ep.status)}>{ep.status}</span>
                            <span style={{ color: "#64748b", fontSize: 13 }}>{ep.number}화</span>
                            <span style={{ ...statusPill("진행 중"), background: `${projectAccent}20`, color: projectAccent }}>{ep.emotionLine || "감정선 미입력"}</span>
                          </div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button onClick={() => moveItem("episodes", ep.id, "up")} style={buttonStyle("light")}>↑</button>
                            <button onClick={() => moveItem("episodes", ep.id, "down")} style={buttonStyle("light")}>↓</button>
                            <button onClick={() => removeItem("episodes", ep.id)} style={buttonStyle("rose")}>삭제</button>
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "120px 1fr 180px", gap: 12 }}>
                          <Field label="화수"><input type="number" value={ep.number} onChange={(e) => patchItem("episodes", ep.id, { number: Number(e.target.value || 0) })} style={inputStyle()} /></Field>
                          <Field label="제목"><input value={ep.title} onChange={(e) => patchItem("episodes", ep.id, { title: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="집필 상태"><select value={ep.status} onChange={(e) => patchItem("episodes", ep.id, { status: e.target.value })} style={inputStyle()}><option>아이디어</option><option>기획 중</option><option>집필 중</option><option>퇴고 중</option><option>완료</option><option>막힘</option></select></Field>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12, marginTop: 12 }}>
                          <Field label="이번 화의 목표"><textarea value={ep.goal} onChange={(e) => patchItem("episodes", ep.id, { goal: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="갈등"><textarea value={ep.conflict} onChange={(e) => patchItem("episodes", ep.id, { conflict: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="중간 전환점"><textarea value={ep.turn} onChange={(e) => patchItem("episodes", ep.id, { turn: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="마지막 후킹"><textarea value={ep.endingHook} onChange={(e) => patchItem("episodes", ep.id, { endingHook: e.target.value })} style={inputStyle(true)} /></Field>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12, marginTop: 12 }}>
                          <Field label="이전 화에서 이어받은 문제"><textarea value={ep.prevProblem} onChange={(e) => patchItem("episodes", ep.id, { prevProblem: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="이번 화에서 해결되는 문제"><textarea value={ep.solvedProblem} onChange={(e) => patchItem("episodes", ep.id, { solvedProblem: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="이번 화에서 새로 생긴 문제"><textarea value={ep.newProblem} onChange={(e) => patchItem("episodes", ep.id, { newProblem: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="다음 화가 반드시 필요한 이유"><textarea value={ep.nextForce} onChange={(e) => patchItem("episodes", ep.id, { nextForce: e.target.value })} style={inputStyle(true)} /></Field>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr 1fr", gap: 12, marginTop: 12 }}>
                          <Field label="이 화 끝에서 바뀌는 것"><textarea value={ep.result} onChange={(e) => patchItem("episodes", ep.id, { result: e.target.value })} style={inputStyle(true)} /></Field>
                          <Field label="주인공 감정선"><input value={ep.emotionLine} onChange={(e) => patchItem("episodes", ep.id, { emotionLine: e.target.value })} style={inputStyle()} /></Field>
                          <Field label="캘린더 날짜"><input type="date" value={ep.scheduleDate || ""} onChange={(e) => patchItem("episodes", ep.id, { scheduleDate: e.target.value })} style={inputStyle()} /></Field>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard title="회차별 자동 캘린더" sub="각 회차를 날짜별로 묶어서 일정처럼 확인">
                  <div style={{ display: "grid", gap: 12 }}>
                    {episodesByDate.map(([date, list]) => (
                      <div key={date} style={{ ...cardStyle(), padding: 14 }}>
                        <div style={{ fontWeight: 900, marginBottom: 10 }}>{date === "미정" ? "날짜 미정" : date}</div>
                        <div style={{ display: "grid", gap: 10 }}>
                          {list.sort((a, b) => Number(a.number) - Number(b.number)).map((ep) => (
                            <div key={ep.id} style={{ ...cardStyle(), padding: 12, background: "#f8fafc" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                                <div>
                                  <strong>{ep.number}화 {ep.title}</strong>
                                  <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>{ep.status} / 감정선: {ep.emotionLine || "미입력"}</div>
                                </div>
                                <span style={statusPill(ep.status)}>{ep.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </>
            )}

            {tab === "draft" && (
              <SectionCard title="집필실" sub="원고 작성, 집필량 기록, 회차 원고 저장, 수정, 기초 오타 점검이 모두 여기서 이뤄짐" right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button onClick={() => setAiPrompt(buildAIReviewPrompt(activeProject, "diagnosis"))} style={buttonStyle("light")}>AI 진단 프롬프트</button><button onClick={() => setAiPrompt(buildAIReviewPrompt(activeProject, "nextEvent"))} style={buttonStyle("light")}>다음 사건 제안</button><button onClick={() => setAiPrompt(buildAIReviewPrompt(activeProject, "motivation"))} style={buttonStyle("light")}>동기 점검</button><button onClick={() => setAiPrompt(buildAIReviewPrompt(activeProject, "hook"))} style={buttonStyle("light")}>후킹 강화</button></div>}>
                <div style={{ display: "grid", gridTemplateColumns: heroColumns, gap: 18 }}>
                  <div style={{ ...cardStyle(), padding: 16, background: "#f8fafc" }}>
                    <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>현재 중심 질문</div>
                    <div style={{ marginTop: 8, fontWeight: 800, lineHeight: 1.6 }}>{activeProject.coreQuestion || "중심 질문을 먼저 적어."}</div>
                    <div style={{ marginTop: 18, fontSize: 12, color: "#64748b", fontWeight: 700 }}>지금 써야 할 화</div>
                    <div style={{ marginTop: 8 }}>{nextEpisode ? `${nextEpisode.number}화 ${nextEpisode.title}` : "회차 없음"}</div>
                    <div style={{ marginTop: 8, color: "#475569", fontSize: 14, lineHeight: 1.7 }}>
                      <div><strong>목표:</strong> {nextEpisode?.goal || "-"}</div>
                      <div><strong>갈등:</strong> {nextEpisode?.conflict || "-"}</div>
                      <div><strong>후킹:</strong> {nextEpisode?.endingHook || "-"}</div>
                      <div><strong>감정선:</strong> {nextEpisode?.emotionLine || "-"}</div>
                      <div><strong>이전 문제:</strong> {nextEpisode?.prevProblem || "-"}</div>
                      <div><strong>새 문제:</strong> {nextEpisode?.newProblem || "-"}</div>
                    </div>
                    <div style={{ marginTop: 18, display: "grid", gap: 8 }}>
                      <div style={{ ...cardStyle(), padding: 12, background: "white" }}>
                        <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>현재 원고 통계</div>
                        <div style={{ marginTop: 8, lineHeight: 1.8 }}>
                          <div><strong>단어 수:</strong> {wordCount}</div>
                          <div><strong>글자 수:</strong> {charCount}</div>
                          <div><strong>용량:</strong> {kbCount} KB</div>
                        </div>
                      </div>
                      <button onClick={saveWordSnapshot} style={buttonStyle("green")}>오늘 집필량 스냅샷 저장</button>
                      <button onClick={saveCurrentDraftAsEpisode} style={buttonStyle("amber")}>현재 원고를 회차 원고로 저장/갱신</button>
                    </div>
                  </div>

                  <div>
                    <Field label="집필 메모 / 실제 원고"><textarea value={activeProject.draft} onChange={(e) => updateProject({ draft: e.target.value })} style={{ ...inputStyle(true), minHeight: 360 }} /></Field>
                    <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                      <SectionMini title="집필량 기록">
                        <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}><button onClick={saveWordSnapshot} style={buttonStyle("green")}>스냅샷 저장</button><button onClick={clearWordSnapshots} style={buttonStyle("rose")}>전체 초기화</button></div>
                        {activeProject.wordLog.length === 0 ? <Empty text="아직 저장된 집필량이 없어." /> : activeProject.wordLog.slice(0, 12).map((w) => (
                          <div key={w.id} style={{ ...cardStyle(), padding: 10, background: "#f8fafc", marginBottom: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                              <div><div style={{ fontWeight: 800 }}>{w.date}</div><div style={{ color: "#64748b", fontSize: 13 }}>{w.words} 단어 / {w.chars}자 / {bytesToKB(w.bytes)} KB</div></div>
                              <button onClick={() => deleteWordSnapshot(w.id)} style={buttonStyle("rose")}>삭제</button>
                            </div>
                          </div>
                        ))}
                      </SectionMini>
                      <SectionMini title="기초 오타/형식 점검">
                        <div style={{ display: "grid", gap: 8 }}>
                          {proofreadIssues.map((issue, idx) => <div key={idx} style={{ ...cardStyle(), padding: 10, background: idx === 0 && issue.includes("크지 않아") ? "#f0fdf4" : "#fff7ed" }}>{issue}</div>)}
                        </div>
                      </SectionMini>
                    </div>
                    <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                      <SectionMini title="저장된 회차 원고">
                        {activeProject.savedDrafts.length === 0 ? <Empty text="아직 저장된 회차 원고가 없어." /> : [...activeProject.savedDrafts].sort((a, b) => Number(a.number) - Number(b.number)).map((d) => (
                          <div key={d.id} style={{ ...cardStyle(), padding: 10, background: "#f8fafc", marginBottom: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", marginBottom: 6 }}><strong>{d.number}화 {d.title}</strong><button onClick={() => deleteSavedDraft(d.id)} style={buttonStyle("rose")}>삭제</button></div>
                            <div style={{ color: "#64748b", fontSize: 13 }}>{d.date} / {d.chars}자 / {bytesToKB(d.bytes)} KB</div>
                            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}><button onClick={() => loadSavedDraft(d)} style={buttonStyle("green")}>불러와서 수정</button></div>
                          </div>
                        ))}
                      </SectionMini>
                      <SectionMini title="AI 점검용 프롬프트 출력">
                        <textarea value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} style={{ ...inputStyle(true), minHeight: 220 }} />
                        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}><button onClick={() => navigator.clipboard.writeText(aiPrompt)} style={buttonStyle("green")}>프롬프트 복사</button><button onClick={() => setAiPrompt("")} style={buttonStyle("rose")}>비우기</button></div>
                      </SectionMini>
                    </div>
                  </div>
                </div>
              </SectionCard>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
