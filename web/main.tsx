import { type CSSProperties, type FormEvent, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

type Source = { n: number; id: string; heading: string; url: string };
type Found = Source & { score: number; excerpt: string };
type CorpusFile = { file: string; passages: { id: string; heading: string }[] };
type Step = "idle" | "searching" | "writing" | "done" | "error";
type State = { step: Step; text: string; found: Found[]; sources: Source[]; message: string; note: string };

const IDLE: State = { step: "idle", text: "", found: [], sources: [], message: "", note: "" };
// Longer than the server allows any one step, so this only fires if the connection itself has stalled.
const QUIET_MS = 70_000;
const EXAMPLES = [
  "How do I run the unit tests?",
  "How do I add a system message before every prompt?",
  "Which metrics come built in?",
  "What is the capital of France?",
];

type Highlight = { active: number | null; setActive: (n: number | null) => void };
const pointing = (n: number, { setActive }: Highlight) => ({
  onMouseEnter: () => setActive(n),
  onMouseLeave: () => setActive(null),
  onFocus: () => setActive(n),
  onBlur: () => setActive(null),
});

// Model output is only ever rendered as text: code blocks, inline code and [n] links are built as elements.
function Answer({ text, sources, highlight }: { text: string; sources: Source[]; highlight: Highlight }) {
  return (
    <>
      {text.split(/```(?:\w+)?\n?/).map((block, i) =>
        i % 2 ? (
          <pre key={i} tabIndex={0}><code>{block.trimEnd()}</code></pre>
        ) : (
          <p key={i}>
            {block.trim().split(/(`[^`\n]+`|\[\d+\])/).map((part, j) => {
              if (part.startsWith("`") && part.endsWith("`")) return <code key={j}>{part.slice(1, -1)}</code>;
              const found = sources.find((s) => part === `[${s.n}]`);
              return found ? (
                <a key={j} className="cite" href={found.url} target="_blank" rel="noreferrer" title={found.heading} {...pointing(found.n, highlight)}>
                  {part}
                </a>
              ) : (
                part
              );
            })}
          </p>
        ),
      )}
    </>
  );
}

// The whole searched corpus, one square per passage. Decorative for screen readers: the list of found
// passages below says the same thing in words.
function Corpus({ files, state, highlight }: { files: CorpusFile[]; state: State; highlight: Highlight }) {
  const found = new Map(state.found.map((f) => [f.id, f.n]));
  const cited = new Set(state.sources.map((s) => s.id));
  const activeId = state.found.find((f) => f.n === highlight.active)?.id;
  let index = 0;
  return (
    <div className={`map ${state.step}`} aria-hidden="true">
      {files.map(({ file, passages }) => (
        <div className="shelf" key={file}>
          <span className="file">{file.replace(".md", "")}</span>
          <span className="cells">
            {passages.map((p) => {
              const n = found.get(p.id);
              const kind = cited.has(p.id) ? "cell cited" : n ? "cell found" : "cell";
              return (
                <span key={p.id} title={p.heading} className={p.id === activeId ? `${kind} active` : kind} style={{ "--i": index++ } as CSSProperties}>
                  {n}
                </span>
              );
            })}
          </span>
        </div>
      ))}
    </div>
  );
}

// The full passage, fetched when first opened.
function Passage({ id }: { id: string }) {
  const [text, setText] = useState("");
  const load = (open: boolean) => {
    if (!open || (text && text !== FAILED)) return;
    fetch(`/api/passage?id=${encodeURIComponent(id)}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ text: string }>) : Promise.reject()))
      .then((passage) => setText(passage.text), () => setText(FAILED));
  };
  return (
    <details onToggle={(e) => load(e.currentTarget.open)}>
      <summary>Read the whole passage</summary>
      <pre tabIndex={0}>{text || "Loading."}</pre>
    </details>
  );
}
const FAILED = "The passage could not be loaded. Close and open to try again.";

function App() {
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>(IDLE);
  const [files, setFiles] = useState<CorpusFile[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const events = useRef<EventSource | null>(null);
  const timer = useRef(0);
  // The last question that got an answer, which a follow-up can build on.
  const [last, setLast] = useState("");
  const highlight = { active, setActive };
  const total = files.reduce((sum, f) => sum + f.passages.length, 0);

  function stop() {
    clearTimeout(timer.current);
    events.current?.close();
    setState((s) => ({ ...s, step: "error", message: "Stopped before the answer was finished.", text: "" }));
  }

  // `previous` is set for a follow-up.
  function ask(text: string, previous = "") {
    const q = text.trim();
    if (!q) return;
    setQuestion(q);
    history.replaceState(null, "", `?q=${encodeURIComponent(q)}`);
    events.current?.close();
    clearTimeout(timer.current);
    setActive(null);
    setLast("");
    setState({ ...IDLE, step: "searching" });

    const prev = previous ? `&prev=${encodeURIComponent(previous)}` : "";
    const source = new EventSource(`/api/ask/stream?q=${encodeURIComponent(q)}${prev}`);
    events.current = source;
    const close = () => {
      clearTimeout(timer.current);
      source.close();
    };
    const fail = (message: string) => {
      close();
      // Unchecked text is not left on the page.
      setState((s) => ({ ...s, step: "error", message, text: "" }));
    };
    const wait = () => {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => fail("The connection went quiet. Ask again."), QUIET_MS);
    };
    const on = (name: string, handle: (data: never) => void) =>
      source.addEventListener(name, (e) => {
        wait();
        handle(JSON.parse((e as MessageEvent).data) as never);
      });
    wait();
    on("found", (found: Found[]) => setState((s) => ({ ...s, step: "writing", found })));
    on("token", (piece: string) => setState((s) => ({ ...s, text: s.text + piece })));
    on("done", (done: { answer: string; sources: Source[]; mode: string; saved?: boolean }) => {
      close();
      const note = [
        done.mode === "keyword" && "Meaning-based search was unavailable, so keywords were used.",
        done.saved && "This answer was saved from an earlier time the question was asked.",
      ].filter(Boolean).join(" ");
      setState((s) => ({ ...s, step: "done", text: done.answer, sources: done.sources, note }));
      // Follow-ups attach to the question that stands on its own, not to an earlier follow-up.
      if (done.sources.length) setLast(previous || q);
    });
    on("failed", (failed: { error: string }) => fail(failed.error));
    source.onerror = () => fail("No answer. You may have asked too many questions in a minute. Wait and try again.");
  }

  useEffect(() => {
    fetch("/api/corpus")
      .then((res) => (res.ok ? (res.json() as Promise<CorpusFile[]>) : []))
      .then(setFiles, () => {});
    // A shared link with ?q= asks its question once.
    const q = new URLSearchParams(location.search).get("q");
    if (q) ask(q.slice(0, 300));
    return () => {
      clearTimeout(timer.current);
      events.current?.close();
    };
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(question);
  };
  const busy = state.step === "searching" || state.step === "writing";

  return (
    <>
      <header>
        <h1>Ask the manual, then check its work.</h1>
        <p>
          askdocs answers questions about{" "}
          <a href="https://github.com/EleutherAI/lm-evaluation-harness">lm-evaluation-harness</a> from its documentation, and shows
          you which parts it read.
        </p>
        <form onSubmit={submit}>
          <label htmlFor="q">Your question</label>
          <div className="row">
            <input id="q" value={question} maxLength={300} required onChange={(e) => setQuestion(e.target.value)} />
            <button disabled={busy}>Ask</button>
            {busy && <button type="button" className="second" onClick={stop}>Stop</button>}
            {last && !busy && (
              <button type="button" className="second" disabled={question.trim() === last} onClick={() => ask(question, last)}>
                Ask as follow-up
              </button>
            )}
          </div>
        </form>
        {last && <p className="hint">A follow-up is read together with “{last}”.</p>}
        <ul className="examples" aria-label="Example questions">
          {EXAMPLES.map((example) => (
            <li key={example}><button type="button" onClick={() => ask(example)}>{example}</button></li>
          ))}
        </ul>
      </header>

      <aside>
        <h2>{total ? `All ${total} passages it can read` : "The documentation"}</h2>
        <Corpus files={files} state={state} highlight={highlight} />
        <p className="key">
          <span className="cell found" /> read for this answer <span className="cell cited" /> cited in it
        </p>
      </aside>

      <main>
          <p role="status" className="status">
            {state.step === "searching"
              ? "Searching the docs."
              : state.step === "writing"
                ? "Writing from 5 passages. Citations are checked at the end."
                : state.step === "done"
                  ? "Answer ready."
                  : state.step === "idle"
                    ? "Ask a question and the answer appears here."
                    : ""}
          </p>
          {state.step === "error" && (
            <p role="alert" className="error">
              {state.message}
              {state.found.length > 0 && " The closest sections of the docs are listed below."}
            </p>
          )}
          {state.note && <p className="note">{state.note}</p>}
          {state.text && (
            <section aria-label="Answer" className={`answer ${state.step}`}>
              <Answer text={state.text} sources={state.sources} highlight={highlight} />
            </section>
          )}
          {state.found.length > 0 && (
            <section className="passages">
              <h2>What search found</h2>
              <ol>
                {state.found.map((f) => {
                  const cited = state.sources.some((s) => s.n === f.n);
                  return (
                    <li key={f.id} className={`${cited ? "cited" : ""} ${active === f.n ? "active" : ""}`} {...pointing(f.n, highlight)}>
                      <span className="number">[{f.n}]</span>
                      <div>
                        <a href={f.url} target="_blank" rel="noreferrer">{f.heading}</a>
                        <p>{f.excerpt}</p>
                        <Passage id={f.id} />
                        {f.score > 0 && <p className="score">
                          <span className="bar" style={{ "--score": Math.max(0, Math.min(1, f.score)) } as CSSProperties} />
                          similarity {f.score.toFixed(2)}
                          {state.step === "done" && <strong>{cited ? ", cited" : ", not cited"}</strong>}
                        </p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
      </main>

      <footer>
        Answers can be wrong: check the source. Questions are sent to Cloudflare Workers AI to be answered. The documentation is
        MIT licensed, copied from the project.
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
