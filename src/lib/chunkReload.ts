import { lazy, type ComponentType } from 'react';

/**
 * Após um novo deploy os arquivos JS mudam de nome (hash). Uma aba aberta com a
 * versão antiga tenta baixar chunks que não existem mais e falha com
 * "Failed to load module script" / "Failed to fetch dynamically imported module".
 * A correção é recarregar a página uma vez para buscar o index.html novo.
 */
const RELOAD_KEY = 'afic:chunk-reload-at';
const RELOAD_GUARD_MS = 30_000; // evita loop se o erro persistir de verdade

export const reloadOnceForNewVersion = (): boolean => {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < RELOAD_GUARD_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage indisponível (modo privado restrito): recarrega mesmo assim
  }
  window.location.reload();
  return true;
};

/** React.lazy que, se o chunk não existir mais, recarrega a página para a versão nova. */
export const lazyWithReload = <T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) =>
  lazy(() =>
    factory().catch((error: unknown) => {
      if (reloadOnceForNewVersion()) {
        // Mantém o Suspense em espera enquanto a página recarrega
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    })
  );

/** Erros de preload do Vite (CSS/JS de chunks) também disparam a recarga. */
export const installChunkErrorRecovery = () => {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnceForNewVersion()) event.preventDefault();
  });
};
