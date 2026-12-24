/**
 * Minimal PHP serialize()/unserialize() support for WordPress option and
 * usermeta values. PHP string lengths are byte counts, so parsing operates on
 * a UTF-8 Buffer rather than JavaScript string indices.
 */

export type PhpValue = string | number | boolean | null | PhpValue[] | { [key: string]: PhpValue };

export function parsePhpSerialized<T = unknown>(input: string | null | undefined): T | null {
  if (!input) return null;
  const buf = Buffer.from(input, "utf8");
  let pos = 0;

  function take(type: string) {
    if (pos >= buf.length || buf.toString("ascii", pos, pos + 1) !== type) {
      throw new Error(`Expected '${type}' at ${pos}`);
    }
    pos += 1;
  }

  function readUntil(marker: string) {
    const end = buf.indexOf(marker, pos, "ascii");
    if (end < 0) throw new Error(`Expected '${marker}' after ${pos}`);
    const text = buf.toString("ascii", pos, end);
    pos = end;
    return text;
  }

  function parse(): PhpValue {
    if (pos >= buf.length) throw new Error("Unexpected end of serialized value");
    const type = buf.toString("ascii", pos, pos + 1);
    pos += 1;
    if (type === "N") {
      take(";");
      return null;
    }
    if (type === "b") {
      take(":");
      const value = readUntil(";");
      take(";");
      return value === "1";
    }
    if (type === "i" || type === "d") {
      take(":");
      const value = Number(readUntil(";"));
      take(";");
      if (!Number.isFinite(value)) throw new Error("Invalid serialized number");
      return value;
    }
    if (type === "s") {
      take(":");
      const length = Number(readUntil(":"));
      take(":");
      if (!Number.isInteger(length) || length < 0)
        throw new Error("Invalid serialized string length");
      take('"');
      const start = pos;
      pos += length;
      if (pos > buf.length) throw new Error("Serialized string exceeds input");
      take('"');
      take(";");
      return buf.toString("utf8", start, start + length);
    }
    if (type === "a") {
      take(":");
      const count = Number(readUntil(":"));
      take(":");
      take("{");
      if (!Number.isInteger(count) || count < 0) throw new Error("Invalid serialized array length");
      const result: Record<string, PhpValue> = {};
      for (let i = 0; i < count; i += 1) {
        const key = parse();
        result[String(key)] = parse();
      }
      take("}");
      return result;
    }
    throw new Error(`Unsupported serialized type '${type}'`);
  }

  try {
    const value = parse();
    return value as T;
  } catch {
    return null;
  }
}

export function serializePhp(value: PhpValue): string {
  if (value === null || value === undefined) return "N;";
  if (typeof value === "boolean") return value ? "b:1;" : "b:0;";
  if (typeof value === "number") {
    return Number.isInteger(value) ? `i:${value};` : `d:${value};`;
  }
  if (typeof value === "string") {
    return `s:${Buffer.byteLength(value, "utf8")}:"${value}";`;
  }
  if (Array.isArray(value)) {
    const items = value
      .map((item, index) => `${serializePhp(index)}${serializePhp(item)}`)
      .join("");
    return `a:${value.length}:{${items}}`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value).filter(([, item]) => item !== undefined);
    const items = entries
      .map(([key, item]) => `${serializePhp(key)}${serializePhp(item)}`)
      .join("");
    return `a:${entries.length}:{${items}}`;
  }
  throw new Error("Unsupported value for PHP serialization");
}
