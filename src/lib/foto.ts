/** Recorta a foto em quadrado e reduz para 256px, para caber no navegador. */
export async function prepararFoto(arquivo: File, lado = 256): Promise<string> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
  if (arquivo.size > 15 * 1024 * 1024) throw new Error('A imagem é muito grande. Escolha uma de até 15 MB.');
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const menor = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = lado;
    canvas.height = lado;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Não foi possível ler a imagem.');
    ctx.drawImage(
      img,
      (img.naturalWidth - menor) / 2,
      (img.naturalHeight - menor) / 2,
      menor,
      menor,
      0,
      0,
      lado,
      lado,
    );
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch (e) {
    throw e instanceof Error && e.message.startsWith('Escolha') ? e : new Error('Não foi possível ler a imagem.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
