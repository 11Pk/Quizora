"use client";

import { ChangeEvent, useMemo, useState } from "react";

type QuestionKind = "mcq" | "short_answer" | "long_answer";

type GeneratedQuestion = {
  question: string;
  type: QuestionKind;
  marks: number;
  options?: string[] | null;
  correct_answer?: string | null;
  expected_answer?: string | null;
  marking_scheme?: string[] | null;
};

type UploadKind = "material" | "pyq";
type UploadStatus = "idle" | "uploading" | "success" | "error";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "/api";

const kindLabels: Record<QuestionKind, string> = {
  mcq: "Multiple choice",
  short_answer: "Short answer",
  long_answer: "Long answer",
};

function Icon({
  name,
  size = 20,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "spark":
      return <svg {...common}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></svg>;
    case "book":
      return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" /><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h6" /></svg>;
    case "upload":
      return <svg {...common}><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" /><path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></svg>;
    case "file":
      return <svg {...common}><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Z" /><path d="M13 3v7h7M8 15h8M8 18h5" /></svg>;
    case "arrow":
      return <svg {...common}><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "chevron":
      return <svg {...common}><path d="m9 18 6-6-6-6" /></svg>;
    case "clock":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "layers":
      return <svg {...common}><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></svg>;
    case "download":
      return <svg {...common}><path d="M12 4v12m0 0 4.5-4.5M12 16l-4.5-4.5" /><path d="M5 20h14" /></svg>;
    case "close":
      return <svg {...common}><path d="m18 6-12 12M6 6l12 12" /></svg>;
    default:
      return <svg {...common}><circle cx="12" cy="12" r="9" /></svg>;
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Home() {
  const [courseId, setCourseId] = useState("");
  const [topic, setTopic] = useState("");
  const [instructions, setInstructions] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [files, setFiles] = useState<Record<UploadKind, File | null>>({
    material: null,
    pyq: null,
  });
  const [uploadStatus, setUploadStatus] = useState<
    Record<UploadKind, UploadStatus>
  >({ material: "idle", pyq: "idle" });
  const [uploadMessage, setUploadMessage] = useState<
    Record<UploadKind, string>
  >({ material: "", pyq: "" });
  const [counts, setCounts] = useState<Record<QuestionKind, number>>({
    mcq: 3,
    short_answer: 2,
    long_answer: 1,
  });
  const [marks, setMarks] = useState<Record<QuestionKind, number>>({
    mcq: 1,
    short_answer: 3,
    long_answer: 5,
  });
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [pyqExamplesUsed, setPyqExamplesUsed] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");

  const totalQuestions = useMemo(
    () => Object.values(counts).reduce((total, count) => total + count, 0),
    [counts],
  );

  function chooseFile(kind: UploadKind, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (file && (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf"))) {
      setFiles((current) => ({ ...current, [kind]: null }));
      setUploadStatus((current) => ({ ...current, [kind]: "error" }));
      setUploadMessage((current) => ({ ...current, [kind]: "Please choose a PDF file." }));
      event.target.value = "";
      return;
    }
    if (file && file.size > 20 * 1024 * 1024) {
      setFiles((current) => ({ ...current, [kind]: null }));
      setUploadStatus((current) => ({ ...current, [kind]: "error" }));
      setUploadMessage((current) => ({ ...current, [kind]: "PDFs must be 20 MB or smaller." }));
      event.target.value = "";
      return;
    }
    setFiles((current) => ({ ...current, [kind]: file }));
    setUploadStatus((current) => ({ ...current, [kind]: "idle" }));
    setUploadMessage((current) => ({ ...current, [kind]: "" }));
  }

  async function uploadFile(kind: UploadKind) {
    const file = files[kind];
    if (!file) {
      setUploadStatus((current) => ({ ...current, [kind]: "error" }));
      setUploadMessage((current) => ({
        ...current,
        [kind]: "Choose a PDF before uploading.",
      }));
      return;
    }
    if (!courseId.trim()) {
      setUploadStatus((current) => ({ ...current, [kind]: "error" }));
      setUploadMessage((current) => ({
        ...current,
        [kind]: "Add your course ID above first.",
      }));
      return;
    }
    if (kind === "pyq" && (!Number.isInteger(Number(year)) || Number(year) < 1900)) {
      setUploadStatus((current) => ({ ...current, [kind]: "error" }));
      setUploadMessage((current) => ({
        ...current,
        [kind]: "Enter a valid exam year.",
      }));
      return;
    }

    setUploadStatus((current) => ({ ...current, [kind]: "uploading" }));
    setUploadMessage((current) => ({ ...current, [kind]: "" }));
    const formData = new FormData();
    formData.append("file", file);

    const endpoint =
      kind === "material"
        ? `/courses/${encodeURIComponent(courseId.trim())}/knowledge-base`
        : `/courses/${encodeURIComponent(courseId.trim())}/pyqs`;
    if (kind === "material") formData.append("type", "pdf");
    else formData.append("year", year);

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail ?? "Upload failed. Please try again.");
      }
      setUploadStatus((current) => ({ ...current, [kind]: "success" }));
      setUploadMessage((current) => ({
        ...current,
        [kind]:
          kind === "material"
            ? `${result.total_chunks ?? "Your"} chunks added to the course library.`
            : `${result.extracted_questions ?? result.count ?? "Your"} questions added to the question bank.`,
      }));
    } catch (error) {
      setUploadStatus((current) => ({ ...current, [kind]: "error" }));
      setUploadMessage((current) => ({
        ...current,
        [kind]:
          error instanceof TypeError
            ? "Couldn't reach the backend. Check that the API is running."
            : error instanceof Error
              ? error.message
              : "Upload failed. Please try again.",
      }));
    }
  }

  async function generateQuestions() {
    setGenerationError("");
    if (!courseId.trim() || !topic.trim()) {
      setGenerationError("Add a course ID and topic to get started.");
      return;
    }
    if (totalQuestions < 1) {
      setGenerationError("Choose at least one question.");
      return;
    }

    const distribution = (Object.keys(counts) as QuestionKind[])
      .filter((type) => counts[type] > 0)
      .map((type) => ({
        type,
        count: counts[type],
        marks: marks[type],
      }));

    setIsGenerating(true);
    try {
      const response = await fetch(`${API_BASE}/questions/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_id: courseId.trim(),
          topic: topic.trim(),
          instructions: instructions.trim(),
          question_config: {
            total_questions: totalQuestions,
            distribution,
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail ?? "Couldn't generate questions.");
      }
      setQuestions(result.questions?.questions ?? []);
      setPyqExamplesUsed(result.pyq_examples_used ?? 0);
      window.setTimeout(
        () =>
          document
            .getElementById("results")
            ?.scrollIntoView({ behavior: "smooth", block: "start" }),
        80,
      );
    } catch (error) {
      setGenerationError(
        error instanceof TypeError
          ? "Couldn't reach the backend. Check that the API is running."
          : error instanceof Error
            ? error.message
            : "Couldn't generate questions. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function updateCount(type: QuestionKind, value: string) {
    const parsed = Number(value);
    setCounts((current) => ({
      ...current,
      [type]: Number.isFinite(parsed) ? Math.min(20, Math.max(0, parsed)) : 0,
    }));
  }

  function updateMarks(type: QuestionKind, value: string) {
    const parsed = Number(value);
    setMarks((current) => ({
      ...current,
      [type]: Number.isFinite(parsed) ? Math.min(100, Math.max(1, parsed)) : 1,
    }));
  }

  function renderUploadCard(kind: UploadKind) {
    const isMaterial = kind === "material";
    const file = files[kind];
    const status = uploadStatus[kind];
    const inputId = `${kind}-file`;

    return (
      <section className="upload-card" aria-labelledby={`${kind}-heading`}>
        <div className={`upload-icon ${isMaterial ? "icon-lilac" : "icon-peach"}`}>
          <Icon name={isMaterial ? "book" : "file"} size={21} />
        </div>
        <div className="upload-card-copy">
          <div className="upload-card-heading">
            <h3 id={`${kind}-heading`}>
              {isMaterial ? "Study material" : "Past papers"}
            </h3>
            <span className="optional-label">{isMaterial ? "CONTENT" : "PYQs"}</span>
          </div>
          <p>
            {isMaterial
              ? "Give Quizora the notes and chapters to learn from."
              : "Add past exams so questions match your exam style."}
          </p>
          <div className={`file-picker ${file ? "has-file" : ""}`}>
            <input
              id={inputId}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => chooseFile(kind, event)}
              aria-label={`Choose ${isMaterial ? "study material" : "past paper"} PDF`}
            />
            <label className="file-picker-trigger" htmlFor={inputId}>
              <span className="file-picker-icon">
                <Icon name={file ? "check" : "upload"} size={17} />
              </span>
              <span className="file-picker-text">
                {file ? file.name : "Choose a PDF"}
                <small>{file ? formatBytes(file.size) : "PDF, up to 20 MB"}</small>
              </span>
            </label>
            {file && (
              <button
                type="button"
                className="remove-file"
                aria-label={`Remove ${file.name}`}
                onClick={(event) => {
                  event.preventDefault();
                  setFiles((current) => ({ ...current, [kind]: null }));
                  setUploadStatus((current) => ({ ...current, [kind]: "idle" }));
                  const input = document.getElementById(inputId) as HTMLInputElement | null;
                  if (input) input.value = "";
                }}
              >
                <Icon name="close" size={15} />
              </button>
            )}
          </div>
          {!isMaterial && (
            <label className="year-field">
              <span>Exam year</span>
              <input
                type="number"
                min="1900"
                max="2100"
                value={year}
                onChange={(event) => setYear(event.target.value)}
                aria-label="Past paper exam year"
              />
            </label>
          )}
          <div className="upload-card-footer">
            <span className={`upload-feedback status-${status}`} role="status">
              {status === "uploading" && <span className="mini-spinner" />}
              {uploadMessage[kind] ||
                (status === "uploading"
                  ? "Uploading PDF…"
                  : status === "success"
                    ? "Ready to use"
                    : "Only text-based PDFs for now")}
            </span>
            <button
              type="button"
              className="text-button"
              onClick={() => void uploadFile(kind)}
              disabled={status === "uploading"}
            >
              {status === "uploading" ? "Uploading" : status === "success" ? "Uploaded" : "Upload"}
              {status !== "uploading" && status !== "success" && (
                <Icon name="arrow" size={15} />
              )}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#" aria-label="Quizora home">
          <span className="brand-mark"><Icon name="spark" size={20} /></span>
          <span>quizora<span className="brand-period">.</span></span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#workspace">Question studio</a>
        </nav>
        <a className="nav-cta" href="#workspace">
          Get started <Icon name="arrow" size={16} />
        </a>
      </header>

      <section className="hero page-width">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR PERSONAL EXAM STUDIO</div>
          <h1>Make every minute of studying <span>count.</span></h1>
          <p className="hero-description">
            Turn your notes and past papers into thoughtful practice questions,
            made just for the way you learn.
          </p>
          <a className="primary-button hero-button" href="#workspace">
            Build your question set <Icon name="arrow" size={18} />
          </a>
          <div className="hero-proof">
            <div className="proof-avatars" aria-hidden="true">
              <span>J</span><span>M</span><span>A</span>
            </div>
            <span><strong>A smarter way to revise</strong><br />Grounded in your own study material</span>
          </div>
        </div>

        <div className="hero-art" aria-label="Example of a generated study question">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-spark art-spark-one"><Icon name="spark" size={19} /></div>
          <div className="art-spark art-spark-two"><Icon name="spark" size={13} /></div>
          <div className="question-preview">
            <div className="preview-topline">
              <span className="preview-label"><span /> QUESTION 01</span>
              <span className="preview-mark">5 marks</span>
            </div>
            <p className="preview-question">
              How might a change in the ecosystem affect the balance between
              these two species?
            </p>
            <div className="preview-answer">
              <span className="answer-icon"><Icon name="spark" size={15} /></span>
              <span><strong>Thoughtfully generated</strong><br />Based on your course notes</span>
            </div>
          </div>
          <div className="floating-note note-top"><span className="note-icon note-lilac"><Icon name="layers" size={17} /></span><span><strong>Your material</strong><small>Used as the source</small></span><Icon name="check" size={16} className="note-check" /></div>
          <div className="floating-note note-bottom"><span className="note-icon note-green"><Icon name="check" size={17} /></span><span><strong>Exam-ready</strong><small>Questions + marking guide</small></span></div>
          <div className="art-caption">A little practice goes a long way <span>✳</span></div>
        </div>
      </section>

      <section className="how-strip" id="how-it-works">
        <div className="page-width how-inner">
          <div className="how-intro">
            <span className="section-kicker">A BETTER WAY TO REVISE</span>
            <h2>Three steps.<br />A clearer picture.</h2>
          </div>
          <div className="how-step">
            <span className="step-number">01</span>
            <span className="step-icon"><Icon name="upload" size={20} /></span>
            <h3>Bring your material</h3>
            <p>Upload class notes and past papers as PDFs.</p>
          </div>
          <div className="how-step">
            <span className="step-number">02</span>
            <span className="step-icon"><Icon name="spark" size={20} /></span>
            <h3>Make it yours</h3>
            <p>Choose your topic, question types and marks.</p>
          </div>
          <div className="how-step">
            <span className="step-number">03</span>
            <span className="step-icon"><Icon name="book" size={20} /></span>
            <h3>Practice with purpose</h3>
            <p>Get a fresh set, with answers to learn from.</p>
          </div>
        </div>
      </section>

      <section className="workspace-section page-width" id="workspace">
        <div className="workspace-heading">
          <div>
            <span className="section-kicker">YOUR WORKSPACE</span>
            <h2>Let&apos;s make a question set.</h2>
            <p>Start with your course, then add a little context.</p>
          </div>
          <div className="workspace-badge"><span /> PRIVATE STUDY SPACE</div>
        </div>

        <div className="workspace-layout">
          <div className="setup-column">
            <section className="workspace-card details-card">
              <div className="card-title-row">
                <span className="number-badge">1</span>
                <div><h3>Set the scene</h3><p>What are you studying today?</p></div>
              </div>
              <div className="input-grid">
                <label className="form-field">
                  <span>Course ID <span className="required">*</span></span>
                  <input
                    value={courseId}
                    onChange={(event) => setCourseId(event.target.value)}
                    placeholder="e.g. biology-101"
                    autoComplete="off"
                  />
                  <small>Use the same ID across material, papers and practice.</small>
                </label>
                <label className="form-field">
                  <span>Topic <span className="required">*</span></span>
                  <input
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder="e.g. Cell division"
                    autoComplete="off"
                  />
                </label>
              </div>
              <label className="form-field instructions-field">
                <span>Anything else to keep in mind? <em>OPTIONAL</em></span>
                <textarea
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder="Focus on real-world examples, make it a little challenging…"
                  rows={3}
                />
              </label>
            </section>

            <section className="workspace-card materials-card">
              <div className="card-title-row">
                <span className="number-badge">2</span>
                <div><h3>Bring your resources</h3><p>Questions stay grounded in what you upload.</p></div>
              </div>
              <div className="upload-grid">
                {renderUploadCard("material")}
                {renderUploadCard("pyq")}
              </div>
            </section>

            <section className="workspace-card config-card">
              <div className="card-title-row">
                <span className="number-badge">3</span>
                <div><h3>Shape your practice</h3><p>Mix question styles to match your exam.</p></div>
                <span className="total-pill"><Icon name="layers" size={15} /> {totalQuestions} questions</span>
              </div>
              <div className="config-table" role="group" aria-label="Question type and marks">
                <div className="config-header"><span>QUESTION TYPE</span><span>HOW MANY</span><span>MARKS EACH</span></div>
                {(Object.keys(counts) as QuestionKind[]).map((type) => (
                  <div className="config-row" key={type}>
                    <span className="type-cell"><span className={`type-dot type-${type}`} />{kindLabels[type]}</span>
                    <label className="number-control">
                      <span className="sr-only">Number of {kindLabels[type]} questions</span>
                      <button type="button" onClick={() => updateCount(type, String(counts[type] - 1))} aria-label={`Decrease ${kindLabels[type]} count`}>−</button>
                      <input type="number" min="0" max="20" value={counts[type]} onChange={(event) => updateCount(type, event.target.value)} />
                      <button type="button" onClick={() => updateCount(type, String(counts[type] + 1))} aria-label={`Increase ${kindLabels[type]} count`}>+</button>
                    </label>
                    <label className="marks-control">
                      <span className="sr-only">Marks per {kindLabels[type]} question</span>
                      <input type="number" min="1" max="100" value={marks[type]} onChange={(event) => updateMarks(type, event.target.value)} />
                      <span>marks</span>
                    </label>
                  </div>
                ))}
              </div>
              <div className="config-note"><Icon name="spark" size={16} /> Question types with a count of zero will be skipped.</div>
            </section>

            {generationError && <p className="error-banner" role="alert">{generationError}</p>}
            <button
              type="button"
              className="primary-button generate-button"
              onClick={() => void generateQuestions()}
              disabled={isGenerating}
            >
              {isGenerating ? <><span className="button-spinner" /> Making your questions…</> : <>Generate my questions <Icon name="arrow" size={18} /></>}
            </button>
            <p className="generate-caption"><Icon name="clock" size={14} /> Usually ready in a few seconds</p>
          </div>

          <aside className="side-column">
            <div className="study-note">
              <span className="note-spark"><Icon name="spark" size={19} /></span>
              <span className="section-kicker">A NOTE ON QUIZORA</span>
              <h3>Practice that starts with <em>your</em> material.</h3>
              <p>Your notes are the source. Past papers guide the style. Every question is made fresh for you.</p>
              <div className="note-divider" />
              <div className="note-points">
                <span><Icon name="check" size={15} /> No copy-pasted past questions</span>
                <span><Icon name="check" size={15} /> Answers to learn from</span>
                <span><Icon name="check" size={15} /> Your own exam mix</span>
              </div>
            </div>
            <div className="tip-card">
              <span className="tip-icon"><Icon name="book" size={18} /></span>
              <div><strong>Little tip</strong><p>More focused notes make for more focused questions. Try one topic at a time.</p></div>
            </div>
          </aside>
        </div>
      </section>

      <section className="results-section page-width" id="results">
        <div className="results-heading">
          <div>
            <span className="section-kicker">MADE FOR YOUR NEXT STUDY SESSION</span>
            <h2>{questions.length ? "Your questions are ready." : "Your practice set will land here."}</h2>
            <p>{questions.length ? `A fresh set for ${topic || "your topic"}. Take them one at a time.` : "Add your course material and generate a set to see your questions here."}</p>
          </div>
          {questions.length > 0 && (
            <button type="button" className="secondary-button" onClick={() => window.print()}>
              <Icon name="download" size={16} /> Save as PDF
            </button>
          )}
        </div>
        {questions.length > 0 ? (
          <div className="results-content">
            <div className="results-summary">
              <span><Icon name="layers" size={16} /> {questions.length} questions</span>
              {pyqExamplesUsed !== null && <span><Icon name="book" size={16} /> {pyqExamplesUsed} past-paper examples used</span>}
              <span><Icon name="check" size={16} /> Answers included</span>
            </div>
            <div className="question-list">
              {questions.map((question, index) => (
                <article className="result-card" key={`${index}-${question.type}`}>
                  <div className="result-card-head">
                    <span className="question-number">Q{String(index + 1).padStart(2, "0")}</span>
                    <span className={`question-type type-label-${question.type}`}>{kindLabels[question.type] ?? question.type}</span>
                    <span className="question-marks">{question.marks} marks</span>
                  </div>
                  <h3>{question.question}</h3>
                  {question.options && question.options.length > 0 && (
                    <ol className="answer-options" type="A">
                      {question.options.map((option, optionIndex) => <li key={optionIndex}>{option}</li>)}
                    </ol>
                  )}
                  {question.correct_answer && (
                    <div className="answer-block correct-answer"><span className="answer-heading"><Icon name="check" size={15} /> Correct answer</span><p>{question.correct_answer}</p></div>
                  )}
                  {question.expected_answer && (
                    <div className="answer-block"><span className="answer-heading"><Icon name="spark" size={15} /> Expected answer</span><p>{question.expected_answer}</p></div>
                  )}
                  {question.marking_scheme && question.marking_scheme.length > 0 && (
                    <div className="marking-block"><strong>Marking guide</strong><ul>{question.marking_scheme.map((item, schemeIndex) => <li key={schemeIndex}>{item}</li>)}</ul></div>
                  )}
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="empty-results">
            <div className="empty-illustration"><span><Icon name="file" size={26} /></span><i /><b /></div>
            <div><strong>Your next great study session starts here.</strong><p>Generated questions, answers and marking guides will show up in this space.</p></div>
            <Icon name="chevron" size={18} className="empty-chevron" />
          </div>
        )}
      </section>

      <footer className="footer page-width">
        <a className="brand footer-brand" href="#"><span className="brand-mark"><Icon name="spark" size={17} /></span><span>quizora<span className="brand-period">.</span></span></a>
        <span>A little more confidence, one question at a time.</span>
        <a href="#workspace">Back to your studio ↑</a>
      </footer>
    </main>
  );
}
