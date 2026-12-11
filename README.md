# Placement assessment

This local demo starts with a practice test on queues and stacks, a prep PDF, one multiple-choice question, and one written question. React displays the test and results. Node checks multiple-choice answers against the server-side answer key and sends written responses with their question, reference answer, and rubric to Python or Gemini.

## Run locally

Install Node.js 20.19+ in the 20.x line or Node.js 22.12+ and Python 3. Run these commands from the project folder.

```sh
npm ci
npm run build
npm start
```

Open [the demo](http://127.0.0.1:3000). Open the prep PDF, select **Queue**, enter a written answer, and submit. Expect **8/11**, with **1/1** for multiple choice and **7/10** for the written answer. The Python mock always returns 7/10 and sample feedback. It requires no API key or Python packages.

## Edit the assessment

Open [author tools](http://127.0.0.1:3000/admin) on the same computer as the server. Add or remove multiple-choice and short or paragraph response questions. Each question can have its own marks. MCQs include answer options and a correct answer. Written questions include a reference answer and rubric for Gemini. Upload a replacement prep PDF up to 10 MB. Save question settings to apply them to new submissions. PDF uploads apply immediately. Settings and the uploaded PDF are saved under `data/` and remain across server restarts. The server listens on loopback, so these author tools are for local use on this computer.

Reload the result page, bookmark its URL, or use **Reopen latest result** from the practice page in the same browser. Node stores results as JSON under `data/results/`. Keep that directory to preserve results across restarts. A result URL grants access to that result on the local demo.

The server defaults to port 3000 on loopback. Set `PORT` to override the port. It uses `python` on Windows and `python3` elsewhere. Set `PYTHON_EXECUTABLE` if your Python executable has a different path.

## Optional Gemini grading

Without `GEMINI_API_KEY`, written answers go to the Python mock grader and return 7/10. To use Gemini, set your Google AI Studio API key in the server environment before starting Node. The key stays on the server and is never sent to React. Optionally set `GEMINI_MODEL` to select another model. The default is `gemini-3.8-flash`.

PowerShell example:

```powershell
$env:GEMINI_API_KEY = "your-key"
npm start
```

Gemini returns a rubric-based score from 0 to 10 and feedback. The saved result identifies whether it used `gemini` or `mock` mode. API access requires internet and may incur usage charges. Compare model scores with your own marks on sample answers before relying on them. The app does not yet include a side-by-side comparison report.

## Verify

```sh
npm test
```

The integration test exercises the real Python mock, checks both correct and incorrect multiple-choice scores, rejects a blank written answer, and reopens the saved result after restarting Node.
