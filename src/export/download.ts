/** Zapis pliku przez pobieranie w przeglądarce. Nie da się potwierdzić, że użytkownik go zapisał. */
export function downloadBlob(name: string, blob: Blob): void {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
