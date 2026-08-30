/** Express 5 types route params as `string | string[]`; our routes always use a single segment. */
export function routeParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export function docId(doc: { _id: { toString(): string } }): string {
  return doc._id.toString();
}
