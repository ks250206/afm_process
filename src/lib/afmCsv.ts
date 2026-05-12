import type { Matrix } from "./types";
import Encoding from "encoding-japanese";

const HEADER_END_WORD = "単位";
const MAX_HEADER_ROWS = 50;

export type AfmCsvDocument = {
  matrix: Matrix;
  rows: string[][];
  rawLines: string[];
  dataStartIndex: number;
  lineEnding: "\n" | "\r\n";
};

export function decodeAfmCsv(buffer: ArrayBuffer): Matrix {
  return decodeAfmCsvDocument(buffer).matrix;
}

export function decodeAfmCsvDocument(buffer: ArrayBuffer): AfmCsvDocument {
  const text = new TextDecoder("shift_jis").decode(buffer);
  return parseAfmCsvDocument(text);
}

export function parseAfmCsv(text: string): Matrix {
  return parseAfmCsvDocument(text).matrix;
}

export function parseAfmCsvDocument(text: string): AfmCsvDocument {
  const lineEnding = text.includes("\r\n") ? "\r\n" : "\n";
  const rawLines = text
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .split("\n")
    .filter((line) => line.length > 0);
  const rows = rawLines.map(parseCsvLine);

  const headerEndIndex = rows
    .slice(0, MAX_HEADER_ROWS)
    .findIndex((row) => row.includes(HEADER_END_WORD));

  if (headerEndIndex < 0) {
    throw new Error("AFM5300E CSV のヘッダー終端「単位」が見つかりません。");
  }

  const dataStartIndex = headerEndIndex + 1;
  const matrix = rows.slice(dataStartIndex).map((row, rowIndex) =>
    row.map((value, colIndex) => {
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) {
        throw new Error(
          `CSV データ部に数値ではない値があります: row=${rowIndex + 1}, col=${colIndex + 1}`,
        );
      }
      return parsed;
    }),
  );

  if (matrix.length === 0 || matrix[0]?.length === 0) {
    throw new Error("CSV データ部が空です。");
  }

  const colCount = matrix[0].length;
  if (!matrix.every((row) => row.length === colCount)) {
    throw new Error("CSV データ部の列数が揃っていません。");
  }

  return { matrix, rows, rawLines, dataStartIndex, lineEnding };
}

export function createHitachiCsvBlob(document: AfmCsvDocument, matrix: Matrix): Blob {
  if (matrix.length !== document.rows.length - document.dataStartIndex) {
    throw new Error("出力データの行数が元CSVと一致しません。");
  }

  const outputLines = document.rawLines.slice(0, document.dataStartIndex);
  matrix.forEach((matrixRow, rowIndex) => {
    if (matrixRow.length !== document.rows[document.dataStartIndex + rowIndex].length) {
      throw new Error(`出力データの列数が元CSVと一致しません。row=${rowIndex + 1}`);
    }
    outputLines.push(serializeCsvLine(matrixRow.map(formatHitachiValue)));
  });

  const csvText = outputLines.join(document.lineEnding) + document.lineEnding;
  const unicodeArray = Encoding.stringToCode(csvText);
  const sjisArray = Encoding.convert(unicodeArray, { from: "UNICODE", to: "SJIS" });
  return new Blob([new Uint8Array(sjisArray)], { type: "text/csv;charset=shift_jis" });
}

function formatHitachiValue(value: number): string {
  return value.toExponential(6).replace("e", "E");
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (char === '"') {
      quoted = !quoted;
      continue;
    }

    if (char === "," && !quoted) {
      fields.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  fields.push(current.trim());
  return fields;
}

function serializeCsvLine(fields: string[]): string {
  return fields.map(serializeCsvField).join(",");
}

function serializeCsvField(field: string): string {
  if (!/[",\r\n]/.test(field)) {
    return field;
  }
  return `"${field.replaceAll('"', '""')}"`;
}
