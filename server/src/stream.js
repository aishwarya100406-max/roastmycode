/**
 * Pipes a Groq chat completion stream to an Express response as plain text.
 * - Sets streaming headers and flushes them up front.
 * - Accumulates the full text and hands it to onComplete (for persistence).
 * - Never throws to the route; AI failures degrade gracefully mid-stream.
 *
 * Returns the accumulated text.
 */
export async function pipeStream(res, { makeStream, headers = {}, onComplete }) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  if (headers['X-Share-Id']) {
    res.setHeader('Access-Control-Expose-Headers', 'X-Share-Id');
  }
  res.flushHeaders?.();

  let full = '';
  try {
    const stream = await makeStream();
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content || '';
      if (delta) {
        full += delta;
        res.write(delta);
      }
    }
  } catch (err) {
    // Surface the real root cause — the SDK collapses network failures into a
    // generic "Connection error.", so log status + the underlying cause.
    const cause = err.cause?.code || err.cause?.message || '';
    console.error('Stream error:', err.status || '', err.name || '', err.message, cause);
    res.write('\n\n_[The response was cut short due to an AI service error.]_');
  }

  try {
    await onComplete?.(full);
  } catch (err) {
    console.error('onComplete error:', err.message);
  }

  res.end();
  return full;
}
