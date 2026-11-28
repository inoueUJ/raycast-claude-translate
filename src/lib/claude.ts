const API_URL = "https://api.anthropic.com/v1/messages";

export class ClaudeError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ClaudeError";
  }
}

type MessagesResponse = {
  type?: string;
  content?: { type: string; text?: string }[];
  stop_reason?: string | null;
  error?: { type?: string; message?: string };
};

export type ClaudeResult = { text: string; truncated: boolean };

/** Claude API に system プロンプトと本文を 1 回送り、返ってきた文章を返す */
export async function askClaude(params: {
  apiKey: string;
  model: string;
  system: string;
  userText: string;
  maxTokens?: number;
}): Promise<ClaudeResult> {
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "x-api-key": params.apiKey.trim(),
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: params.model,
        // 既定の Haiku 5.5 は思考にも同じ上限を使うので余裕を持たせる（その分タイムアウトも長め）
        max_tokens: params.maxTokens ?? 16000,
        system: params.system,
        messages: [{ role: "user", content: params.userText }],
      }),
      signal: AbortSignal.timeout(180_000),
    });
  } catch (e) {
    throw new ClaudeError(`通信エラー: ${e instanceof Error ? e.message : String(e)}`);
  }

  const raw = await res.text();
  let data: MessagesResponse;
  try {
    data = JSON.parse(raw) as MessagesResponse;
  } catch {
    throw new ClaudeError(`想定外の応答です（HTTP ${res.status}）: ${raw.slice(0, 300)}`, res.status);
  }

  if (!res.ok || data.type === "error") {
    const detail = data.error?.message ?? raw.slice(0, 300);
    throw new ClaudeError(`API エラー（HTTP ${res.status} / ${data.error?.type ?? "unknown"}）: ${detail}`, res.status);
  }

  // 安全フィルターによる拒否は HTTP 200 で返り、content は空か途中まで。途中の訳は完成品に見えるので捨てる
  if (data.stop_reason === "refusal") {
    throw new ClaudeError("モデルがこの文章の処理を断りました（stop_reason: refusal）");
  }

  const text = (data.content ?? [])
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("")
    .trim();
  if (!text) {
    throw new ClaudeError(`結果が空でした（stop_reason: ${data.stop_reason ?? "不明"}）`);
  }
  return { text, truncated: data.stop_reason === "max_tokens" };
}
