# afmProcess

AFM5300E CSV をブラウザ内で読み込み、矩形マスクによる行方向補正を行う静的 Web アプリです。

## Stack

- Vite + React + TypeScript
- Tailwind CSS
- Oxlint / Oxfmt

## Usage

```sh
pnpm install
pnpm dev
```

ブラウザで `http://127.0.0.1:5173/` を開くと、同梱サンプルが自動で読み込まれます。

## Scripts

```sh
pnpm dev
pnpm build
pnpm preview
pnpm lint
pnpm fmt
pnpm check
```

`pnpm check` は `oxlint` と production build を実行します。
