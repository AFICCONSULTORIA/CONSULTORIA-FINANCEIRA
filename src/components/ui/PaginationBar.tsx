import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildPageNumbers } from '../../utils/pagination';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  itemLabel = 'registros',
  onPageChange,
}) => {
  if (totalItems === 0) return null;

  const pages = buildPageNumbers(page, totalPages);

  return (
    <nav className="admin-pagination" aria-label="Paginação da listagem">
      <span className="admin-pagination__summary">
        Exibindo <strong>{startIndex}–{endIndex}</strong> de <strong>{totalItems}</strong> {itemLabel}
      </span>

      {totalPages > 1 && (
        <div className="admin-pagination__controls">
          <button
            type="button"
            className="admin-pagination__btn"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Página anterior"
          >
            <ChevronLeft size={15} />
            <span>Anterior</span>
          </button>

          <div className="admin-pagination__pages">
            {pages.map((entry, idx) =>
              entry === 'ellipsis' ? (
                <span key={`e-${idx}`} className="admin-pagination__ellipsis" aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  className={`admin-pagination__page ${entry === page ? 'admin-pagination__page--active' : ''}`}
                  onClick={() => onPageChange(entry)}
                  aria-current={entry === page ? 'page' : undefined}
                >
                  {entry}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className="admin-pagination__btn"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Próxima página"
          >
            <span>Próxima</span>
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </nav>
  );
};
