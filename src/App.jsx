import { useState, useRef } from "react";
import "./App.css";

const LANGUAGES = ["JavaScript", "TypeScript", "Python", "Java", "PHP", "C++", "Go", "Rust", "Other"];

function ScoreMeter({ score }) {
	const pct = (score / 10) * 100;
	const color = score <= 3 ? "var(--accent-emerald)" : score <= 6 ? "var(--accent-amber)" : "var(--accent-red)";
	const label = score <= 2 ? "Actually decent" : score <= 4 ? "Meh code" : score <= 6 ? "Yikes" : score <= 8 ? "Dumpster fire" : "HELP";

	return (
		<div className="score-section">
			<div className="score-header">
				<span className="score-label">Roast Score</span>
				<span className="score-value" style={{ color }}>
					{score}<span className="score-total">/10</span>
				</span>
			</div>
			<div className="progress-container">
				<div
					className="progress-bar"
					style={{
						width: `${pct}%`,
						background: color,
						boxShadow: `0 0 12px ${color}44`
					}}
				/>
			</div>
			<div className="score-description">{label}</div>
		</div>
	);
}

export default function RoastMyCode() {
	const [code, setCode] = useState("");
	const [lang, setLang] = useState("JavaScript");
	const [loading, setLoading] = useState(false);
	const [result, setResult] = useState(null);
	const [error, setError] = useState(null);
	const textareaRef = useRef();

	async function handleRoast() {
		if (!code.trim()) { textareaRef.current?.focus(); return; }
		setLoading(true);
		setError(null);
		setResult(null);

		const prompt = `You are a brutal but funny code roaster. A developer submitted ${lang} code for review.

			Respond ONLY with a valid JSON object — no markdown, no backticks, no explanation:
			{
				"score": <integer 1-10, where 10 = absolutely catastrophic code>,
				"roast": "<3-5 sentences of savage, witty roast. Mock bad naming, inefficiency, weird logic, overengineering. Be creative and funny, but not cruel>",
				"fixes": "1. <fix one>\\n2. <fix two>\\n3. <fix three>\\n4. <fix four if needed>"
			}

			Code to roast:
			${code}`;

		try {
			const res = await fetch("http://localhost:3001/api/roast", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ prompt })
			});

			const data = await res.json();

			if (data.error) throw new Error(data.error);

			const raw = data.text
				.replace(/```json|```/g, "")
				.replace(/[\x00-\x1F\x7F]/g, " ")
				.trim();
			const parsed = JSON.parse(raw);

			setResult({
				score: Math.min(10, Math.max(1, parseInt(parsed.score))),
				roast: parsed.roast,
				fixes: parsed.fixes
			});

		} catch (e) {
			setError(e.message || "Something went wrong.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="app-container">
			<div className="content-wrapper">

				{/* Header */}
				<header className="header">
					<div className="title-row">
						<span className="flame-emoji">🔥</span>
						<h1>roast my code</h1>
					</div>
					<p>paste your code. prepare for consequences.</p>
				</header>

				{/* Controls */}
				<div className="controls">
					<select
						value={lang}
						onChange={e => setLang(e.target.value)}
						className="language-select"
					>
						{LANGUAGES.map(l => <option key={l}>{l}</option>)}
					</select>
					<span className="char-count">
						{code.length} characters
					</span>
				</div>

				{/* Code input */}
				<div className="editor-wrapper">
					<textarea
						ref={textareaRef}
						value={code}
						onChange={e => setCode(e.target.value)}
						placeholder={`// paste your ${lang} code here...`}
						className="code-textarea"
						spellCheck="false"
					/>
				</div>

				{/* Button */}
				<button
					onClick={handleRoast}
					disabled={loading}
					className={`roast-button ${loading ? "pulse" : ""}`}
				>
					{loading ? "Roasting..." : "🔥 Roast It"}
				</button>

				{/* Error */}
				{error && (
					<div className="error-msg">
						<span>⚠</span> {error}
					</div>
				)}

				{/* Result */}
				{result && (
					<div className="results-container">
						<ScoreMeter score={result.score} />

						<div className="result-card roast-card">
							<div className="card-header">
								<span>🔥</span> The Roast
							</div>
							<div className="card-body">
								<p className="roast-text">{result.roast}</p>
							</div>
						</div>

						<div className="result-card fix-card">
							<div className="card-header">
								<span>🛠</span> How to Fix It
							</div>
							<div className="card-body">
								<pre className="fix-text">{result.fixes}</pre>
							</div>
						</div>
					</div>
				)}

			</div>
		</div>
	);
}
