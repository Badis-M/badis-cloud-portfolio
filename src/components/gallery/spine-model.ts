function waitForConnection(signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resume, 400);
    function cleanup() {
      window.clearTimeout(timer);
      window.removeEventListener("online", resume);
      signal.removeEventListener("abort", cancel);
    }
    function resume() {
      if (!navigator.onLine) return;
      cleanup();
      resolve();
    }
    function cancel() {
      cleanup();
      reject(signal.reason);
    }
    window.addEventListener("online", resume);
    signal.addEventListener("abort", cancel, { once: true });
  });
}

export async function fetchSpineModel(source: URL, signal: AbortSignal): Promise<ArrayBuffer> {
  async function read() {
    const response = await fetch(source, { signal });
    if (!response.ok) throw new Error(`Spine model returned HTTP ${response.status}`);
    return response.arrayBuffer();
  }
  try {
    return await read();
  } catch (error) {
    // A reset can also interrupt the body after the CDN has already returned 200.
    if (signal.aborted || !(error instanceof TypeError)) throw error;
    await waitForConnection(signal);
    return read();
  }
}
