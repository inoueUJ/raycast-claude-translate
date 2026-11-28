import {
  Action,
  ActionPanel,
  Detail,
  Icon,
  getPreferenceValues,
  getSelectedText,
  openExtensionPreferences,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { askClaude, ClaudeError } from "./claude";
import { plainToMarkdown } from "./markdown";

const MAX_CHARS = 20_000;

type Prefs = { apiKey: string; model?: string };

/** 各コマンドが定義する内容: 入力テキストから system プロンプトと表示ラベルを作る */
export type TextTask = (input: string) => { system: string; label: string };

type State =
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "error"; message: string; auth: boolean }
  | { kind: "done"; input: string; output: string; paste: string; footer: string };

// クリップボードには意図的にフォールバックしない。
// Clipboard.readText() は Raycast のクリップボード履歴から読むため、古い無関係な内容を送ってしまうことがある
async function readSelection(): Promise<string | null> {
  try {
    const selected = await getSelectedText();
    return selected.trim() ? selected : null;
  } catch {
    return null; // 選択なし、または選択を読めないアプリ
  }
}

export function TextCommand({ task }: { task: TextTask }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const raw = await readSelection();
      if (cancelled) return;
      if (!raw) return setState({ kind: "empty" });
      const input = raw.trim();
      if (input.length > MAX_CHARS) {
        return setState({
          kind: "error",
          message: `テキストが長すぎます（${input.length} 文字）。${MAX_CHARS} 文字以内にしてください。`,
          auth: false,
        });
      }
      // 貼り付けで選択範囲を置き換えるとき、元の前後の空白（段落末の改行など）を残す
      const lead = raw.slice(0, raw.length - raw.trimStart().length);
      const trail = raw.slice(raw.trimEnd().length);

      const prefs = getPreferenceValues<Prefs>();
      const model = prefs.model?.trim() || "claude-haiku-5-5";
      const { system, label } = task(input);
      try {
        const result = await askClaude({
          apiKey: prefs.apiKey,
          model,
          system,
          userText: `<text>\n${input}\n</text>`,
        });
        if (cancelled) return;
        const notes = [label, model];
        if (result.truncated) notes.push("⚠️ 長すぎて途中で切れています");
        setState({
          kind: "done",
          input,
          output: result.text,
          paste: lead + result.text + trail,
          footer: notes.join(" · "),
        });
      } catch (e) {
        if (cancelled) return;
        const auth = e instanceof ClaudeError && (e.status === 401 || e.status === 403);
        setState({ kind: "error", message: e instanceof Error ? e.message : String(e), auth });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openPrefs = <Action title="拡張機能の設定を開く" icon={Icon.Gear} onAction={openExtensionPreferences} />;

  if (state.kind === "loading") {
    return <Detail isLoading markdown="" />;
  }
  if (state.kind === "empty") {
    return (
      <Detail
        markdown={"## テキストが見つかりません\n\n文章を選択してから、もう一度実行してください。選択を読み取れないアプリもあります。"}
        actions={<ActionPanel>{openPrefs}</ActionPanel>}
      />
    );
  }
  if (state.kind === "error") {
    const hint = state.auth ? "\n\nAPI キーが正しいか、設定を確認してください（Enter で設定を開きます）。" : "";
    return (
      <Detail
        markdown={`## エラー\n\n${plainToMarkdown(state.message)}${hint}`}
        actions={<ActionPanel>{openPrefs}</ActionPanel>}
      />
    );
  }
  return (
    <Detail
      markdown={`${plainToMarkdown(state.output)}\n\n---\n\n${plainToMarkdown(state.footer)}`}
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="結果をコピー" content={state.output} />
          <Action.Paste title="結果を貼り付け" content={state.paste} />
          <Action.CopyToClipboard
            title="原文をコピー"
            content={state.input}
            shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
          />
          {openPrefs}
        </ActionPanel>
      }
    />
  );
}
