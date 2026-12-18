export function readText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function readSecret(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export function queryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
