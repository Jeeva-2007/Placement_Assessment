import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function Brand() {
  return (
    <a className="brand" href="/" aria-label="Meridian Assessment home">
      <span className="brand-mark">M</span>
      <span>MERIDIAN <span className="brand-light">ASSESSMENT</span></span>
    </a>
  );
}

function Editor() {
  const [settings, setSettings] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { api('/api/admin/test').then(setSettings).catch((failure) => setError(failure.message)); }, []);

  function updateQuestion(index, field, value) {
    setSettings((current) => {
      const next = structuredClone(current);
      if (field.startsWith('option-')) next.questions[index].options[Number(field.slice(7))] = value;
      else next.questions[index][field] = field === 'correctOption' || field === 'maxScore' ? Number(value) : value;
      return next;
    });
  }

  function addQuestion(type) {
    const question = type === 'mcq'
      ? { type, question: '', options: ['', '', '', ''], correctOption: 0, maxScore: 1 }
      : { type, responseLength: 'paragraph', question: '', referenceAnswer: '', rubric: '', maxScore: 10 };
    setSettings((current) => ({ ...current, questions: [...current.questions, question] }));
  }

  function removeQuestion(index) {
    setSettings((current) => ({ ...current, questions: current.questions.filter((_, position) => position !== index) }));
  }

  function changeOptionCount(questionIndex, change) {
    setSettings((current) => {
      const next = structuredClone(current);
      const question = next.questions[questionIndex];
      const count = Math.min(8, Math.max(2, question.options.length + change));
      question.options = Array.from({ length: count }, (_, index) => question.options[index] || '');
      question.correctOption = Math.min(question.correctOption, count - 1);
      return next;
    });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true); setError(''); setMessage('');
    try { const response = await api('/api/admin/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) }); setMessage(response.message); }
    catch (failure) { setError(failure.message); }
    finally { setSaving(false); }
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(''); setMessage('');
    try {
      const response = await fetch('/api/admin/prep', { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage('Prep PDF uploaded successfully.');
    } catch (failure) { setError(failure.message); }
  }

  if (!settings) return <><nav className="topbar"><Brand /></nav><main className="shell"><p role="status">Loading author tools…</p></main></>;
  return <>
    <nav className="topbar"><Brand /><a className="saved-link" href="/">Candidate view ↗</a></nav>
    <main className="shell editor-shell">
      <div className="eyebrow">ASSESSMENT SETUP <span>/</span> AUTHOR TOOLS</div>
      <div className="editor-heading"><div><p className="assessment-type">CONTENT MANAGEMENT</p><h1>Edit assessment</h1><p className="subtitle">Update questions, answer key, marking guide and preparation material.</p></div></div>
      {error && <p role="alert" className="error">{error}</p>}{message && <p role="status" className="success-message">{message}</p>}
      <form className="editor-form" onSubmit={save}>
        <section className="editor-card"><div className="editor-card-head"><span>01</span><div><h2>Assessment details</h2><p>Set a title candidates will see.</p></div></div><label className="field-label">Assessment title<input value={settings.title} onChange={(event) => setSettings({ ...settings, title: event.target.value })} required /></label></section>
        {settings.questions.map((question, questionIndex) => <section className="editor-card" key={questionIndex}>
          <div className="editor-card-head"><span>{String(questionIndex + 2).padStart(2, '0')}</span><div><h2>{question.type === 'mcq' ? 'Multiple choice' : 'Written response'}</h2><p>{question.type === 'mcq' ? 'Add options and select the answer key.' : 'Add a short or paragraph response prompt, reference answer, and rubric.'}</p></div><button className="remove-question" type="button" onClick={() => removeQuestion(questionIndex)} aria-label={`Remove question ${questionIndex + 1}`}>Remove</button></div>
          <label className="field-label">Question<textarea rows="2" value={question.question} onChange={(event) => updateQuestion(questionIndex, 'question', event.target.value)} required /></label>
          <label className="field-label">Marks<input type="number" min="1" max="100" value={question.maxScore} onChange={(event) => updateQuestion(questionIndex, 'maxScore', event.target.value)} required /></label>
          {question.type === 'mcq' ? <>
            <div className="answer-options">{question.options.map((item, index) => <label className="field-label" key={index}>Option {String.fromCharCode(65 + index)}<input value={item} onChange={(event) => updateQuestion(questionIndex, `option-${index}`, event.target.value)} required /></label>)}</div>
            <div className="option-count-actions"><button type="button" className="add-question" onClick={() => changeOptionCount(questionIndex, 1)} disabled={question.options.length >= 8}>＋ Add option</button><button type="button" className="add-question" onClick={() => changeOptionCount(questionIndex, -1)} disabled={question.options.length <= 2}>− Remove last option</button></div>
            <label className="field-label">Correct answer<select value={question.correctOption} onChange={(event) => updateQuestion(questionIndex, 'correctOption', event.target.value)}>{question.options.map((item, index) => <option key={index} value={index}>{String.fromCharCode(65 + index)} · {item || 'Untitled option'}</option>)}</select></label>
          </> : <>
            <label className="field-label">Response size<select value={question.responseLength} onChange={(event) => updateQuestion(questionIndex, 'responseLength', event.target.value)}><option value="short">Short response</option><option value="paragraph">Paragraph response</option></select></label>
            <label className="field-label">Reference answer<textarea rows="4" value={question.referenceAnswer} onChange={(event) => updateQuestion(questionIndex, 'referenceAnswer', event.target.value)} required /></label>
            <label className="field-label">Marking rubric<textarea rows="3" value={question.rubric} onChange={(event) => updateQuestion(questionIndex, 'rubric', event.target.value)} required /></label>
          </>}
        </section>)}
        <div className="add-question-actions"><button type="button" className="add-question" onClick={() => addQuestion('mcq')}>＋ Add multiple choice</button><button type="button" className="add-question" onClick={() => addQuestion('written')}>＋ Add written question</button></div>
        <section className="editor-card"><div className="editor-card-head"><span>PDF</span><div><h2>Preparation PDF</h2><p>Upload the PDF candidates can open before answering.</p></div></div>
          <label className="upload-control"><span className="resource-icon">PDF</span><span><strong>Choose a PDF file</strong><small>PDF format · Maximum file size 10 MB</small></span><input type="file" accept="application/pdf,.pdf" onChange={upload} /></label>
          <a className="text-link current-pdf" href="/prep.pdf" target="_blank" rel="noreferrer">Preview current preparation PDF ↗</a>
        </section>
        <div className="editor-actions"><span>Changes are saved for future submissions.</span><button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save assessment changes'} <span aria-hidden="true">→</span></button></div>
      </form>
    </main>
  </>;
}

function App() {
  if (window.location.pathname === '/admin') return <Editor />;
  const [resultId] = useState(() => new URLSearchParams(window.location.search).get('result'));
  const [test, setTest] = useState(null);
  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedResultId, setSavedResultId] = useState(() => localStorage.getItem('placement.latestResult'));

  useEffect(() => {
    const request = resultId ? api(`/api/results/${encodeURIComponent(resultId)}`) : api('/api/test');
    request.then((data) => {
      if (resultId) setResult(data);
      else {
        setTest(data);
        setAnswers(data.questions.map(() => ({})));
      }
    }).catch((failure) => setError(failure.message));
  }, [resultId]);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const grade = await api('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      window.history.replaceState(null, '', `/?result=${grade.id}`);
      setResult(grade);
      localStorage.setItem('placement.latestResult', grade.id);
      setSavedResultId(grade.id);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <nav className="topbar">
        <Brand />
        <div className="topbar-right">
          <a className="saved-link author-link" href="/admin">Author tools</a>
          <span className="secure-label"><span className="secure-dot" /> SECURE ASSESSMENT</span>
          {!resultId && !result && savedResultId && (
            <a className="saved-link" href={`/?result=${encodeURIComponent(savedResultId)}`}>Previous result <span aria-hidden="true">↗</span></a>
          )}
        </div>
      </nav>
      <main className="shell">
        <div className="eyebrow">CANDIDATE ASSESSMENT <span>/</span> DATA STRUCTURES</div>
        {error && <p role="alert" className="error">{error}</p>}
        {!test && !result && !error && <p role="status" className="loading">Loading assessment…</p>}
        {resultId && !result && error && <a href="/" className="text-link">Return to assessment</a>}
        {result ? (
          <>
            <section className="result-hero">
              <div>
                <div className="status-kicker"><span className="status-icon">✓</span> ASSESSMENT COMPLETE</div>
                <h1>Your assessment<br />summary</h1>
                <p className="hero-copy">Your responses have been evaluated. Review your marks and feedback below.</p>
              </div>
              <div className="result-total">
                <span className="total-label">TOTAL SCORE</span>
                <strong>{result.score}<span>/{result.maxScore}</span></strong>
                <span className="grading-mode">{result.mode === 'gemini' ? 'Gemini evaluation' : 'Sample evaluation'}</span>
              </div>
            </section>
            <section className="result-grid" aria-label="Assessment feedback">
              {(result.questions || [result.mcq, result.written].filter(Boolean)).map((question, index) => (
                <article className="result-card" key={index}>
                  <div className="card-index">{String(index + 1).padStart(2, '0')} <span>{question.type === 'mcq' ? 'KNOWLEDGE CHECK' : 'WRITTEN RESPONSE'}</span></div>
                  <h2>{question.type === 'mcq' ? 'Multiple choice' : 'Written response'}</h2>
                  <div className="section-score">{question.score}<span> / {question.maxScore} {question.maxScore === 1 ? 'mark' : 'marks'}</span></div>
                  <div className="feedback-box"><span className="feedback-label">FEEDBACK</span><p>{question.feedback}</p></div>
                </article>
              ))}
            </section>
            <a href="/" className="button-link">Return to assessment</a>
          </>
        ) : test && (
          <>
            <section className="assessment-heading">
              <div>
                <p className="assessment-type">TECHNICAL SCREEN <span>•</span> {test.questions.reduce((sum, question) => sum + question.maxScore, 0)} MARKS</p>
                <h1>{test.title}</h1>
                <p className="subtitle">Demonstrate your understanding of core data structures.</p>
              </div>
              <a className="resource-button" href={test.prepUrl} target="_blank" rel="noreferrer">
                <span className="resource-icon">PDF</span>
                <span><strong>Preparation guide</strong><small>Queues and stacks · Open PDF ↗</small></span>
              </a>
            </section>
            <div className="assessment-layout">
              <form className="question-column" onSubmit={submit} aria-busy={submitting}>
                {test.questions.map((question, questionIndex) => <section className="question-card" key={questionIndex}>
                  <div className="question-meta"><span>QUESTION {String(questionIndex + 1).padStart(2, '0')} <i>•</i> {question.type === 'mcq' ? 'MULTIPLE CHOICE' : question.responseLength === 'short' ? 'SHORT RESPONSE' : 'WRITTEN RESPONSE'}</span><span>{question.maxScore} {question.maxScore === 1 ? 'MARK' : 'MARKS'}</span></div>
                  <h2>{question.question}</h2>
                  {question.type === 'mcq' ? <fieldset className="options">
                    <legend className="sr-only">Select one answer</legend>
                    {question.options.map((label, index) => (
                      <label className={answers[questionIndex]?.option === index ? 'option selected' : 'option'} key={index}>
                        <input type="radio" name={`question-${questionIndex}`} required checked={answers[questionIndex]?.option === index}
                          onChange={() => setAnswers((current) => current.map((item, position) => position === questionIndex ? { option: index } : item))} disabled={submitting} />
                        <span className="option-letter">{String.fromCharCode(65 + index)}</span><span className="option-label">{label}</span><span className="option-radio" aria-hidden="true" />
                      </label>
                    ))}
                  </fieldset> : <>
                    <textarea aria-label={question.question} value={answers[questionIndex]?.answer || ''} maxLength={4000} required disabled={submitting}
                      onChange={(event) => setAnswers((current) => current.map((item, position) => position === questionIndex ? { answer: event.target.value } : item))}
                      rows={question.responseLength === 'short' ? 3 : 6}
                      placeholder={question.responseLength === 'short' ? 'Enter a concise response…' : 'Write a clear explanation and support it with an example…'} />
                    <div className="input-footer"><span>Response evaluated against the marking rubric.</span><span>{(answers[questionIndex]?.answer || '').length} / 4,000</span></div>
                  </>}
                </section>)}
                <div className="submit-row">
                  <span className="submission-note"><span className="lock-icon">▣</span> Your responses are saved securely on submission.</span>
                  <button type="submit" disabled={submitting || answers.length !== test.questions.length || answers.some((item, index) => test.questions[index].type === 'mcq' ? !Number.isInteger(item?.option) : !item?.answer?.trim())}>
                    {submitting ? 'Evaluating…' : 'Submit assessment'} <span aria-hidden="true">→</span>
                  </button>
                </div>
              </form>
              <aside className="assessment-aside">
                <section className="aside-card">
                  <span className="aside-label">ASSESSMENT OVERVIEW</span>
                  <div className="overview-row"><span>Questions</span><strong>{test.questions.length}</strong></div>
                  <div className="overview-row"><span>Total marks</span><strong>{test.questions.reduce((sum, question) => sum + question.maxScore, 0)}</strong></div>
                  <div className="overview-row"><span>Format</span><strong>MCQ + written</strong></div>
                  <div className="overview-divider" />
                  <div className="progress-label"><span>COMPLETION</span><strong>{answers.filter((item) => Number.isInteger(item?.option) || item?.answer?.trim()).length} / {test.questions.length}</strong></div>
                  <div className="progress-track"><span style={{ width: `${answers.filter((item) => Number.isInteger(item?.option) || item?.answer?.trim()).length / test.questions.length * 100}%` }} /></div>
                </section>
                <section className="guidance-card">
                  <span className="guidance-icon">i</span>
                  <div><strong>Before you submit</strong><p>Answer every question. Written responses are evaluated against their reference answer and marking rubric.</p></div>
                </section>
              </aside>
            </div>
          </>
        )}
        <footer className="page-footer"><span>MERIDIAN ASSESSMENT</span><span>PLACEMENT SCREENING <i>·</i> SECURE SESSION</span></footer>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
