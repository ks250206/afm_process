# afmProcess

AFM5300E CSV をブラウザ内で読み込み、矩形マスクを使って行方向補正を行う静的 Web アプリです。サーバー処理や Python 実行環境は不要で、CSV 読込、mask 編集、補正結果表示、画像・CSV・HTML 出力までブラウザ内で完結します。

## Features

- AFM5300E CSV 読込
- Reference / Correction mask の矩形編集
- mask の移動、リサイズ、削除、undo
- Before / After / Filter / mask / Histogram 表示
- Before / After / Filter の表示 range と log 表示切替
- Histogram の linear / log x-axis、log count y-axis、CSV / PNG 出力
- 補正後 AFM CSV 出力
- Screen HTML / Report HTML 出力
- Go executable による単体バイナリ配布

## Stack

- Vite + React + TypeScript
- Tailwind CSS
- Oxlint / Oxfmt
- Go executable build

## Development

```sh
pnpm install
pnpm dev
```

Open `http://127.0.0.1:5173/`.

## Scripts

```sh
pnpm dev
pnpm build
pnpm preview
pnpm lint
pnpm test
pnpm fmt
pnpm fmt:check
pnpm check
```

`pnpm check` runs lint, tests, and a production build.

## Binary Build

Create a local executable that serves the built static app:

```sh
pnpm binary:build
./bin/afmprocess
```

Build Intel Mac and Windows x86_64 executables:

```sh
pnpm binary:build:macos-x64
pnpm binary:build:windows-x64
```

Bun executable build scripts are also kept as explicit alternatives:

```sh
pnpm binary:build:bun
pnpm binary:build:bun-windows-x64
```

Output files are written under `bin/` and are not tracked by git.

The executable starts a local server at `http://127.0.0.1:4173/` by default. You can override the port:

```sh
./bin/afmprocess --port 4183
```

## License

MIT License. See [LICENSE](./LICENSE).
