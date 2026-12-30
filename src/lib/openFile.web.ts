/** Always a download, so a shared web page or script is never run in the browser. */
export async function openFile(uri: string, name = 'file') {
  const blob = await (await fetch(uri)).blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
