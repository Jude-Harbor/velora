export interface FileData {
  data: ArrayBuffer;
  /** MIME type when the platform knows it (browsers do: recordings are WebM, not M4A). */
  type?: string;
}

/** A picked or recorded file (web: blob/data/http URI). */
export async function readFile(uri: string): Promise<FileData> {
  const blob = await (await fetch(uri)).blob();
  return { data: await blob.arrayBuffer(), type: blob.type.split(';')[0] || undefined };
}
