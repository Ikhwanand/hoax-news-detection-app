import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  FiActivity,
  FiArrowRight,
  FiBarChart2,
  FiClock,
  FiFileText,
  FiShield,
  FiTrendingUp,
  FiUploadCloud,
} from "react-icons/fi";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const fallbackDistributions = {
  manipulated: [
    { label: "MANIPULATED", probability: 0.58 },
    { label: "MISLEADING", probability: 0.28 },
    { label: "SATIR", probability: 0.14 },
  ],
  political: [
    { label: "MISLEADING", probability: 0.44 },
    { label: "SALAH", probability: 0.38 },
    { label: "SATIR", probability: 0.18 },
  ],
  satire: [
    { label: "SATIR", probability: 0.62 },
    { label: "MISLEADING", probability: 0.26 },
    { label: "SALAH", probability: 0.12 },
  ],
  default: [
    { label: "SALAH", probability: 0.41 },
    { label: "MISLEADING", probability: 0.37 },
    { label: "SATIR", probability: 0.22 },
  ],
};

const fallbackPredict = (text) => {
  if (!text) return null;
  const lowered = text.toLowerCase();
  let distribution = fallbackDistributions.default;

  if (lowered.includes("deepfake") || lowered.includes("ai generator") || lowered.includes("photoshop")) {
    distribution = fallbackDistributions.manipulated;
  } else if (lowered.includes("parody") || lowered.includes("satire") || lowered.includes("joke")) {
    distribution = fallbackDistributions.satire;
  } else if (lowered.includes("government") || lowered.includes("president") || lowered.includes("politic")) {
    distribution = fallbackDistributions.political;
  }

  const probabilities = distribution.map((item, index) => ({
    ...item,
    id: index,
  }));

  return {
    prediction: probabilities[0].label,
    probabilities,
    fallback: true,
  };
};

const parseCsvLine = (line) => {
  const pattern = /("([^"]|"")*"|[^,]+)/g;
  const matches = line.match(pattern) || [];
  return matches.map((cell) => cell.replace(/^"|"$/g, "").replace(/""/g, '"').trim());
};

const parseCsv = (raw) => {
  const lines = raw.split(/\r?\n/).filter((line) => line.trim().length);
  if (!lines.length) return [];

  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = parseCsvLine(line);
    const row = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? "";
    });
    return row;
  });
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.6, ease: "easeOut" } },
};

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const ProbabilityBars = ({ probabilities }) => (
  <div className="mt-4 space-y-3">
    {probabilities.map((item) => (
      <div key={item.label}>
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-300">
          <span>{item.label}</span>
          <span>{(item.probability * 100).toFixed(1)}%</span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all"
            style={{ width: `${Math.max(item.probability * 100, 3)}%` }}
          />
        </div>
      </div>
    ))}
  </div>
);

const HighlightCard = ({ icon, title, description }) => (
  <motion.div
    variants={fadeInUp}
    className="rounded-2xl border border-slate-800/60 bg-slate-900/40 p-6 text-sm text-slate-300 shadow-2xl shadow-indigo-500/10"
  >
    <div className="flex items-center gap-3 text-indigo-300">
      {icon}
      <span className="text-xs font-semibold uppercase tracking-widest text-indigo-200">{title}</span>
    </div>
    <p className="mt-3 leading-relaxed text-slate-200">{description}</p>
  </motion.div>
);

const BatchTable = ({ items }) => (
  <motion.div
    initial="hidden"
    animate="visible"
    variants={stagger}
    className="overflow-hidden rounded-2xl border border-slate-800/60 bg-slate-950/60"
  >
    <div className="grid grid-cols-12 border-b border-slate-800/60 bg-slate-900/60 px-5 py-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
      <span className="col-span-1">#</span>
      <span className="col-span-5">Snippet</span>
      <span className="col-span-3">Prediction</span>
      <span className="col-span-3 text-right">Confidence</span>
    </div>
    <div className="divide-y divide-slate-800/60">
      {items.map((item) => (
        <motion.div
          key={item.id}
          variants={fadeInUp}
          className="grid grid-cols-12 px-5 py-2 text-sm text-slate-200 hover:bg-slate-900/50"
        >
          <span className="col-span-1 font-semibold text-slate-400">{item.id}</span>
          <span className="col-span-5 pr-4 text-slate-300">{item.snippet}</span>
          <span className="col-span-3 font-semibold text-indigo-300">{item.prediction}</span>
          <span className="col-span-3 text-right font-semibold text-slate-200">
            {(item.confidence * 100).toFixed(1)}%
          </span>
        </motion.div>
      ))}
    </div>
  </motion.div>
);

const StatusPill = ({ tone = "info", children }) => {
  const styles = {
    info: "bg-indigo-500/10 text-indigo-200 border-indigo-500/30",
    warning: "bg-amber-500/10 text-amber-200 border-amber-500/30",
    danger: "bg-red-500/10 text-red-200 border-red-500/30",
    success: "bg-emerald-500/10 text-emerald-200 border-emerald-500/30",
  };

  return (
    <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${styles[tone]}`}>
      {children}
    </div>
  );
};

function App() {
  const [inputText, setInputText] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysisError, setAnalysisError] = useState("");
  const [loadingSingle, setLoadingSingle] = useState(false);

  const [batchItems, setBatchItems] = useState([]);
  const [batchMeta, setBatchMeta] = useState(null);
  const [loadingBatch, setLoadingBatch] = useState(false);
  const [batchError, setBatchError] = useState("");

  const insights = useMemo(
    () => [
      {
        icon: <FiTrendingUp className="h-5 w-5" />,
        title: "Narrative Trends",
        description: "Monitor topic clusters and emotional triggers that drive hoax virality in real time.",
      },
      {
        icon: <FiActivity className="h-5 w-5" />,
        title: "Risk Heatmap",
        description: "Blend classifier output with amplification velocity to prioritize rapid responses.",
      },
      {
        icon: <FiClock className="h-5 w-5" />,
        title: "Response Playbooks",
        description: "Trigger counter narratives, newsroom alerts, and policy escalation in minutes.",
      },
    ],
    []
  );

  const showFallbackWarning = analysisResult?.fallback || batchMeta?.fallback;

  const handleSubmit = async () => {
    setLoadingSingle(true);
    setAnalysisError("");

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();
      const probabilities = Array.isArray(data.probabilities)
        ? data.probabilities
        : Object.entries(data.probabilities ?? {}).map(([label, probability]) => ({
            label,
            probability,
          }));

      const ordered = probabilities
        .map((item) => ({
          label: item.label ?? item.class ?? item[0],
          probability: typeof item.probability === "number" ? item.probability : item[1],
        }))
        .filter((item) => item.label)
        .sort((a, b) => b.probability - a.probability);

      setAnalysisResult({
        prediction: data.prediction || data.label || ordered?.[0]?.label || "UNKNOWN",
        probabilities: ordered,
        fallback: false,
      });
    } catch (error) {
      console.warn("Single prediction fallback activated:", error);
      setAnalysisResult(fallbackPredict(inputText));
      setAnalysisError("Backend not reachable. Showing demo classification instead.");
    } finally {
      setLoadingSingle(false);
    }
  };

  const handleCsvUpload = async (file) => {
    setBatchError("");
    setBatchItems([]);
    setBatchMeta(null);
    if (!file) return;

    setLoadingBatch(true);
    try {
      const raw = await file.text();
      const rows = parseCsv(raw);
      const candidateColumns = ["text", "clean_text", "post_text", "content"];
      const textColumn = candidateColumns.find((col) => col in (rows[0] || {}));

      if (!textColumn) {
        throw new Error(`No valid text column found. Include one of: ${candidateColumns.join(", ")}`);
      }

      const payload = rows
        .map((row) => String(row[textColumn] ?? "").trim())
        .filter(Boolean);

      if (!payload.length) {
        throw new Error("No rows with text content found in the uploaded file.");
      }

      const response = await fetch(`${API_BASE_URL}/predict/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts: payload }),
      });

      let finalItems;

      if (response.ok) {
        const data = await response.json();
        const predictions = data.predictions || data.results || [];

        finalItems = payload.map((text, index) => {
          const item = predictions[index] || {};
          const label = item.prediction || item.label || item.predicted_label || "UNKNOWN";
          const probabilities = item.probabilities || item.scores || {};
          const confidence = typeof item.confidence === "number"
            ? item.confidence
            : Math.max(...Object.values(probabilities || {}).map(Number).concat(0));

          return {
            id: index + 1,
            originalText: text,
            snippet: text.length > 160 ? `${text.slice(0, 157)}...` : text,
            prediction: label,
            confidence: Number.isFinite(confidence) ? confidence : 0,
          };
        });

        setBatchMeta({
          filename: file.name,
          total: payload.length,
          fallback: false,
        });
      } else {
        throw new Error(await response.text());
      }

      setBatchItems(finalItems.slice(0, 15));
    } catch (error) {
      console.warn("Batch prediction fallback activated:", error);
      const raw = await file.text();
      const rows = parseCsv(raw);
      const candidateColumns = ["text", "clean_text", "post_text", "content"];
      const textColumn = candidateColumns.find((col) => col in (rows[0] || {}));

      const fallbackItems = (rows || [])
        .map((row, index) => {
          const text = String(row[textColumn] ?? "").trim();
          if (!text) return null;
          const prediction = fallbackPredict(text);
          const confidence = prediction?.probabilities?.[0]?.probability ?? 0;
          return {
            id: index + 1,
            originalText: text,
            snippet: text.length > 160 ? `${text.slice(0, 157)}...` : text,
            prediction: prediction?.prediction || "UNKNOWN",
            confidence,
          };
        })
        .filter(Boolean)
        .slice(0, 15);

      setBatchItems(fallbackItems);
      setBatchMeta({
        filename: file.name,
        total: fallbackItems.length,
        fallback: true,
      });
      setBatchError("Batch endpoint not reachable. Displaying demo classifications instead.");
    } finally {
      setLoadingBatch(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-700/10 via-slate-900 to-slate-950" />
        <motion.div
          initial="hidden"
          animate="visible"
          variants={stagger}
          className="relative mx-auto flex w-full max-w-6xl flex-col px-6 pb-24 pt-12 lg:px-8"
        >
          <motion.header variants={fadeIn} className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-3 text-lg font-semibold tracking-tight text-white">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500 text-base font-bold">
                HN
              </span>
              Hoax Navigator
            </div>
            <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
              <a className="transition hover:text-white" href="#classify">Classifier</a>
              <a className="transition hover:text-white" href="#batch">Batch Mode</a>
              <a className="transition hover:text-white" href="#insights">Insights</a>
            </nav>
            <button className="hidden rounded-full bg-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-400 md:block">
              Launch Dashboard
            </button>
          </motion.header>

          <motion.main variants={stagger} className="mt-20 grid gap-14 lg:grid-cols-[minmax(0,1fr),minmax(0,420px)]">
            <div className="space-y-12">
              <motion.section variants={fadeInUp} className="space-y-8">
                <StatusPill>
                  <FiShield className="h-4 w-4" />
                  Production ready hoax intelligence
                </StatusPill>
                <h1 className="max-w-3xl text-4xl font-light tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Classify narratives, surface manipulation, safeguard the truth.
                </h1>
                <p className="max-w-2xl text-lg leading-relaxed text-slate-300">
                  Connect your hoax classification model to a modern analyst cockpit. Instantly predict labels, inspect confidence scores, and triage bulk submissions without leaving the browser.
                </p>
                <div className="flex flex-wrap items-center gap-6 text-sm text-slate-300">
                  <div className="flex items-center gap-2">
                    <FiTrendingUp className="h-4 w-4 text-indigo-400" />
                    Adaptive pipeline: text cleaning, TF-IDF, logistic classifier.
                  </div>
                  <div className="flex items-center gap-2">
                    <FiBarChart2 className="h-4 w-4 text-indigo-400" />
                    Probabilities surfaced for every verdict.
                  </div>
                </div>
              </motion.section>

              <motion.section
                id="classify"
                variants={fadeInUp}
                className="rounded-3xl border border-slate-800/70 bg-slate-900/50 p-8 shadow-xl shadow-indigo-500/10 backdrop-blur"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">Single Text Classification</h2>
                  <StatusPill tone="info">
                    <FiFileText className="h-4 w-4" />
                    Real time inference
                  </StatusPill>
                </div>
                <p className="mt-3 text-sm text-slate-300">
                  Paste any claim, caption, or article snippet. The model will predict the hoax label that best matches the content.
                </p>
                <textarea
                  className="mt-6 h-52 w-full rounded-2xl border border-slate-800/70 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  placeholder="Paste the claim or news text here..."
                  value={inputText}
                  onChange={(event) => setInputText(event.target.value)}
                />
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-400 disabled:pointer-events-none disabled:opacity-60"
                    onClick={handleSubmit}
                    disabled={!inputText.trim() || loadingSingle}
                  >
                    {loadingSingle ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Running inference...
                      </>
                    ) : (
                      <>
                        Run Classification
                        <FiArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                  <span className="text-xs text-slate-500">
                    Point the API base URL in VITE_API_BASE_URL to connect the real model.
                  </span>
                </div>

                {analysisError && (
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="mt-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
                  >
                    {analysisError}
                  </motion.div>
                )}

                {analysisResult && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-8 rounded-3xl border border-indigo-500/40 bg-indigo-500/10 p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 text-sm text-indigo-200">
                        <FiShield className="h-5 w-5" />
                        Model verdict
                      </div>
                      <StatusPill tone={analysisResult.fallback ? "warning" : "success"}>
                        <FiActivity className="h-4 w-4" />
                        {analysisResult.fallback ? "Demo output" : "Live output"}
                      </StatusPill>
                    </div>
                    <div className="mt-4 text-3xl font-semibold tracking-tight text-white">
                      {analysisResult.prediction || "-"}
                    </div>
                    <ProbabilityBars probabilities={analysisResult.probabilities || []} />
                  </motion.div>
                )}
              </motion.section>

              <motion.section
                id="insights"
                variants={stagger}
                className="grid gap-6 sm:grid-cols-3"
              >
                {insights.map((item) => (
                  <HighlightCard key={item.title} icon={item.icon} title={item.title} description={item.description} />
                ))}
              </motion.section>
            </div>

            <motion.aside
              id="batch"
              variants={scaleIn}
              className="space-y-8 rounded-3xl border border-slate-800/60 bg-slate-900/40 p-8 shadow-xl shadow-indigo-500/10 backdrop-blur"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Batch Upload</h2>
                <StatusPill tone="info">
                  <FiUploadCloud className="h-4 w-4" />
                  CSV Support
                </StatusPill>
              </div>
              <p className="text-sm text-slate-300">
                Upload a CSV with a column named text, clean_text, post_text, or content. We will classify each row and surface the top 15 results.
              </p>
              <label
                htmlFor="csv-upload"
                className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 px-6 py-12 text-center transition hover:border-indigo-500/60 hover:bg-indigo-500/5"
              >
                <FiUploadCloud className="h-10 w-10 text-indigo-400" />
                <span className="text-sm font-semibold text-white">Drop CSV here or click to browse</span>
                <span className="text-xs text-slate-400">Max 5 MB / UTF-8 encoding recommended</span>
                <input
                  id="csv-upload"
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(event) => event.target.files?.[0] && handleCsvUpload(event.target.files[0])}
                />
              </label>

              {(batchError || showFallbackWarning) && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100"
                >
                  {batchError ||
                    "Batch endpoint not reachable. Showing demo classifications until the API is available."}
                </motion.div>
              )}

              {loadingBatch && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="flex items-center gap-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-100"
                >
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-300/60 border-t-white" />
                  Parsing CSV and running classification...
                </motion.div>
              )}

              {batchMeta && !loadingBatch && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="flex items-center justify-between rounded-2xl border border-slate-800/60 bg-slate-950/50 px-4 py-3 text-xs text-slate-300"
                >
                  <div className="flex items-center gap-2">
                    <FiFileText className="h-4 w-4 text-indigo-300" />
                    <span>{batchMeta.filename}</span>
                  </div>
                  <div className="font-semibold text-indigo-200">{batchMeta.total} rows</div>
                </motion.div>
              )}

              {!!batchItems.length && !loadingBatch && (
                <motion.div
                  initial="hidden"
                  animate="visible"
                  variants={stagger}
                  className="space-y-4"
                >
                  <BatchTable items={batchItems} />
                  <p className="text-xs text-slate-500">
                    Showing up to 15 rows. Connect the batch endpoint to export full results or enable downloads.
                  </p>
                </motion.div>
              )}

              <div className="space-y-6 rounded-3xl border border-slate-800/60 bg-slate-950/50 p-6 text-xs text-slate-300">
                <div className="flex items-center gap-3 text-indigo-200">
                  <FiShield className="h-4 w-4" />
                  Implementation Checklist
                </div>
                <ul className="space-y-3 font-medium">
                  <li>- Expose POST /predict to return label and probabilities.</li>
                  <li>- Optionally add POST /predict/batch for CSV uploads.</li>
                  <li>- Set VITE_API_BASE_URL in your .env file to point at the backend.</li>
                  <li>- Swap the lightweight CSV parser with papaparse if you need RFC compliance.</li>
                </ul>
              </div>
            </motion.aside>
          </motion.main>

          <motion.footer variants={fadeIn} className="mt-24 border-t border-slate-800/60 pt-6 text-xs text-slate-500">
            (c) {new Date().getFullYear()} Hoax Navigator. Inspired by the Streamlit workflow, now wrapped in a modern React experience.
          </motion.footer>
        </motion.div>
      </div>
    </div>
  );
}

export default App;
