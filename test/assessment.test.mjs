import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createAssessmentServer } from '../server.mjs';

test('grades mock submissions and reopens a result after a server restart', async (t) => {
  const resultDir = await mkdtemp(join(tmpdir(), 'placement-test-'));
  let server;
  async function start() {
    server = createAssessmentServer({ resultDir }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    return `http://127.0.0.1:${server.address().port}`;
  }
  function close() {
    return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
  t.after(async () => {
    if (server?.listening) await close();
    await rm(resultDir, { recursive: true, force: true });
  });

  let origin = await start();
  const questions = await (await fetch(`${origin}/api/test`)).json();
  assert.equal(questions.questions.length, 2);
  assert.deepEqual(Object.keys(questions.questions[0]).sort(), ['maxScore', 'options', 'question', 'type']);
  assert.deepEqual(Object.keys(questions.questions[1]).sort(), ['maxScore', 'question', 'responseLength', 'type']);

  function submit(option, answer) {
    return fetch(`${origin}/api/results`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ option, answer }),
    });
  }

  assert.equal((await submit(1, '   ')).status, 400);
  const answer = 'A queue serves arrivals in order, as in a line at a ticket counter.';
  const response = await submit(questions.questions[0].options.indexOf('Queue'), answer);
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.equal(result.mode, 'mock');
  assert.equal(result.mcq.score, 1);
  assert.equal(result.written.score, 7);
  assert.equal(result.score, 8);
  assert.equal(result.maxScore, 11);
  assert.match(result.written.feedback, /Sample feedback/);
  const incorrect = await (await submit(0, answer)).json();
  assert.equal(incorrect.score, 7);

  await close();
  origin = await start();
  const reopened = await fetch(`${origin}/api/results/${result.id}`);
  assert.equal(reopened.status, 200);
  assert.deepEqual(await reopened.json(), result);
});
