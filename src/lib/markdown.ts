/**
 * プレーンテキストを、Markdown として解釈されずそのまま表示される形に変換する。
 * Raycast の Detail は CommonMark に加えて GFM（表・取り消し線）と数式（KaTeX）も解釈する。
 * `\[` や `$` は数式の区切りになるので、`[` `]` `$` はバックスラッシュではなく文字参照で逃がす。
 */
export function plainToMarkdown(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      line
        .replace(/&/g, "&amp;") // 最初に置換する（後で入れる文字参照を壊さないため）
        .replace(/[\\`*_#~|]/g, "\\$&")
        .replace(/</g, "&lt;")
        .replace(/\[/g, "&#91;")
        .replace(/\]/g, "&#93;")
        .replace(/\$/g, "&#36;")
        .replace(/^(\s*)([>+=-])/, "$1\\$2")
        .replace(/^(\s*\d+)([.)])/, "$1\\$2")
        // 行頭の空白はインデントのコードブロックになったり消えたりするので &nbsp; にする
        .replace(/^[ \t]+/, (s) => "&nbsp;".repeat(s.replace(/\t/g, "    ").length)),
    )
    .join("  \n");
}
