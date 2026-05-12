import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Glob } from "bun";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const distDir = `${rootDir}/dist`;
const tempDir = `${rootDir}/.binary-tmp`;
const entryPath = `${tempDir}/serve-dist.ts`;
const target = getArg("--target") ?? "bun";
const outputPath = `${rootDir}/bin/${getOutputName(target)}`;

await rm(tempDir, { recursive: true, force: true });
await mkdir(tempDir, { recursive: true });
await mkdir(dirname(outputPath), { recursive: true });

const files = Array.from(new Glob("**/*").scanSync(distDir))
  .filter((path) => !path.endsWith("/"))
  .sort();

if (!files.includes("index.html")) {
  throw new Error("dist/index.html was not found. Run pnpm build before building the binary.");
}

const imports: string[] = [];
const routes: string[] = [];

for (const [index, distPath] of files.entries()) {
  const importName = `asset${index}`;
  const absolutePath = `${distDir}/${distPath}`;
  const importPath = posix.relative(tempDir, absolutePath).replaceAll("\\", "/");
  const routePath = `/${distPath}`;
  imports.push(`import ${importName} from ${JSON.stringify(importPath)} with { type: "file" };`);
  routes.push(`  [${JSON.stringify(routePath)}, ${importName}],`);

  if (distPath === "index.html") {
    routes.push(`  ["/", ${importName}],`);
  }
}

await writeFile(
  entryPath,
  `${imports.join("\n")}
import { file, serve } from "bun";

const routes = new Map<string, string>([
${routes.join("\n")}
]);

const mimeTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
};

function getArg(name: string): string | null {
  const prefix = \`\${name}=\`;
  const inline = Bun.argv.find((arg) => arg.startsWith(prefix));
  if (inline) {
    return inline.slice(prefix.length);
  }

  const index = Bun.argv.indexOf(name);
  return index >= 0 ? (Bun.argv[index + 1] ?? null) : null;
}

function contentType(pathname: string): string {
  const name = pathname.split("/").pop() ?? "";
  const dotIndex = name.lastIndexOf(".");
  const extension = dotIndex >= 0 ? name.slice(dotIndex) : "";
  return mimeTypes[extension] ?? "application/octet-stream";
}

const host = getArg("--host") ?? Bun.env.HOST ?? "127.0.0.1";
const port = Number(getArg("--port") ?? Bun.env.PORT ?? "4173");

const server = serve({
  hostname: host,
  port,
  fetch(request) {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);
    const asset = routes.get(pathname) ?? routes.get("/index.html");

    if (!asset) {
      return new Response("Not found", { status: 404 });
    }

    return new Response(file(asset), {
      headers: {
        "Content-Type": contentType(pathname === "/" ? "/index.html" : pathname),
      },
    });
  },
});

console.log(\`afmProcess is running at http://\${server.hostname}:\${server.port}/\`);
`,
);

const result = await Bun.build({
  entrypoints: [entryPath],
  compile: {
    outfile: outputPath,
  },
  minify: true,
  target,
});

await rm(tempDir, { recursive: true, force: true });

if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

console.log(`Built ${relative(rootDir, outputPath)} from ${files.length} dist files.`);

function getArg(name: string): string | null {
  const prefix = `${name}=`;
  const inline = Bun.argv.find((arg) => arg.startsWith(prefix));
  if (inline) {
    return inline.slice(prefix.length);
  }

  const index = Bun.argv.indexOf(name);
  return index >= 0 ? (Bun.argv[index + 1] ?? null) : null;
}

function getOutputName(targetName: string): string {
  if (targetName === "bun") {
    return "afmprocess";
  }
  if (targetName.startsWith("bun-windows-")) {
    return `afmprocess-${targetName.replace(/^bun-/, "")}.exe`;
  }
  return `afmprocess-${targetName.replace(/^bun-/, "")}`;
}
