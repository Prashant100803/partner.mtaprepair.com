// Read a JSON response safely. An empty or non-JSON reply (server restarting, proxy error, network
// problem) becomes a clear message instead of "Unexpected end of JSON input".
export async function readJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) {
    if (res.ok) return null;
    throw new Error(res.status >= 500 || res.status === 0
      ? 'Cannot reach the server right now. Please wait a moment and try again.'
      : `Request failed (${res.status}). Please try again.`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(res.status >= 500 ? 'The server is temporarily unavailable. Please try again in a moment.' : 'Unexpected response from the server. Please try again.');
  }
}
