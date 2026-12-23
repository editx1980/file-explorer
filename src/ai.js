'use strict';
// Offline AI layer: talks only to a local Ollama server. No web search, no outside services.
const OLLAMA_URL = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const MAX_CONTEXT_CHARS = Math.max(200, Number(process.env.AI_MAX_CONTEXT_CHARS) || 4000);

function aiError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

async function listModels() {
  let res;
  try {
    res = await fetch(OLLAMA_URL + '/api/tags', { signal: AbortSignal.timeout(2500) });
  } catch {
    throw aiError(
      'OLLAMA_OFF',
      'Ollama is not reachable at ' + OLLAMA_URL + '. Start the Ollama app (or run "ollama serve"), then press Check again.'
    );
  }
  if (!res.ok) {
    throw aiError('OLLAMA_OFF', 'Ollama at ' + OLLAMA_URL + ' answered with HTTP ' + res.status + '. Press Check again.');
  }
  let data;
  try {
    data = await res.json();
  } catch {
    throw aiError('OLLAMA_OFF', 'Ollama at ' + OLLAMA_URL + ' gave an unexpected answer. Press Check again.');
  }
  return (data.models || []).map((m) => m.name).filter(Boolean);
}

// Check the local Ollama connection and installed models.
async function status() {
  try {
    const models = await listModels();
    if (models.length === 0) {
      return {
        ok: false,
        code: 'NO_MODEL',
        url: OLLAMA_URL,
        models: [],
        message: 'Ollama is running at ' + OLLAMA_URL + ', but no model is installed. Run "ollama pull llama3.2" (or any other model) in a terminal, then press Check again.',
      };
    }
    return { ok: true, url: OLLAMA_URL, models };
  } catch (err) {
    return { ok: false, code: err.code || 'OLLAMA_OFF', url: OLLAMA_URL, models: [], message: err.message };
  }
}

// Ask the local model a question about the given (already limited) context text.
async function chat({ model, question, contextText, contextLabel }) {
  const q = String(question || '').trim();
  if (!q) throw aiError('BAD_INPUT', 'Type a question first.');

  let models;
  try {
    models = await listModels();
  } catch (err) {
    throw err;
  }
  if (models.length === 0) {
    throw aiError(
      'NO_MODEL',
      'Ollama is running at ' + OLLAMA_URL + ', but no model is installed. Run "ollama pull llama3.2" in a terminal, then press Check again.'
    );
  }
  const chosen = model && models.includes(model) ? model : models[0];
  if (model && !models.includes(model)) {
    throw aiError('NO_MODEL', 'Model "' + model + '" is not installed in Ollama. Installed models: ' + models.join(', ') + '.');
  }

  let context = String(contextText || '');
  if (context.length > MAX_CONTEXT_CHARS) context = context.slice(0, MAX_CONTEXT_CHARS);

  const label = String(contextLabel || 'selected item');
  const system = [
    'You are a local, offline assistant inside a file explorer.',
    'Answer with only the context below and general knowledge needed to explain it.',
    'Do not use web search, network access, or outside services.',
    'If the context is not enough to answer, say so clearly.',
    '',
    'Context (' + label + '):',
    '"""',
    context || '(no text content)',
    '"""',
  ].join('\n');

  let res;
  try {
    res = await fetch(OLLAMA_URL + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: chosen,
        stream: false,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: q },
        ],
        options: { temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(180000),
    });
  } catch (err) {
    if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw aiError('TIMEOUT', 'Ollama did not answer in time. The model may still be loading. Try again.');
    }
    throw aiError('OLLAMA_OFF', 'Lost the connection to Ollama at ' + OLLAMA_URL + '. Make sure Ollama is running, then press Check again.');
  }
  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.text()).slice(0, 300);
    } catch {
      // Ignore body read errors.
    }
    throw aiError('OLLAMA_ERROR', 'Ollama answered with HTTP ' + res.status + (detail ? ': ' + detail : ''));
  }
  const data = await res.json();
  const answer = data && data.message && data.message.content ? String(data.message.content) : '';
  return { model: chosen, answer: answer || '(The model returned an empty answer.)' };
}

module.exports = { OLLAMA_URL, MAX_CONTEXT_CHARS, status, chat };
