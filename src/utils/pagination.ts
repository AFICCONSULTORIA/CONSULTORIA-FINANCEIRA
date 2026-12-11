export const DEFAULT_ADMIN_PAGE_SIZE = 15;

export interface PaginationResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  hasPrev: boolean;
  hasNext: boolean;
}

/**
 * Pagina uma lista em memória garantindo limites seguros de página.
 */
export function paginateItems<T>(
  allItems: readonly T[],
  requestedPage: number,
  pageSize: number = DEFAULT_ADMIN_PAGE_SIZE
): PaginationResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = allItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage || 1)), totalPages);

  if (totalItems === 0) {
    return {
      items: [],
      page: 1,
      pageSize: safePageSize,
      totalItems: 0,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0,
      hasPrev: false,
      hasNext: false,
    };
  }

  const zeroStart = (page - 1) * safePageSize;
  const zeroEnd = Math.min(zeroStart + safePageSize, totalItems);

  return {
    items: allItems.slice(zeroStart, zeroEnd),
    page,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    startIndex: zeroStart + 1,
    endIndex: zeroEnd,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
}

/**
 * Retorna a sequência de números de página (com 'ellipsis' quando necessário)
 * para exibição compacta na barra de paginação.
 */
export function buildPageNumbers(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);

  return pages;
}
