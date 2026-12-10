export type ShareResult = 'shared' | 'downloaded' | 'cancelled' | 'failed';

/**
 * Abre a folha de compartilhamento (iPhone: "Salvar em Arquivos") ou baixa o arquivo.
 * Chamar direto do toque, sem await antes, para o iOS aceitar.
 */
export async function shareFile(name: string, content: string, mime: string): Promise<ShareResult> {
  const file = new File([content], name, { type: mime });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file], title: name });
      return 'shared';
    } catch (e) {
      return (e as Error).name === 'AbortError' ? 'cancelled' : 'failed';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}
