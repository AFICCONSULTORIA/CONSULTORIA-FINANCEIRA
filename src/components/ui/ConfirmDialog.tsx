import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import './ConfirmDialog.css';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'brand';
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm deve ser usado dentro de <ConfirmProvider>');
  }
  return ctx.confirm;
};

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  const confirm = useCallback((input: ConfirmOptions | string): Promise<boolean> => {
    const options: ConfirmOptions =
      typeof input === 'string'
        ? { title: 'Confirmar ação', message: input, tone: 'danger' }
        : { title: 'Confirmar ação', tone: 'danger', ...input };

    return new Promise<boolean>((resolve) => {
      setState({ options, resolve });
    });
  }, []);

  const handleClose = useCallback(
    (result: boolean) => {
      setState((current) => {
        if (current) current.resolve(result);
        return null;
      });
    },
    []
  );

  useEffect(() => {
    if (!state) return;
    cancelBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state, handleClose]);

  const tone = state?.options.tone ?? 'danger';

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}

      {state && (
        <div
          className="confirm-overlay"
          onClick={() => handleClose(false)}
          role="presentation"
        >
          <div
            className="confirm-dialog anim-fade-up"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="confirm-dialog__close"
              onClick={() => handleClose(false)}
              aria-label="Fechar confirmação"
            >
              <X size={18} />
            </button>

            <div className="confirm-dialog__head">
              <div className={`confirm-dialog__icon confirm-dialog__icon--${tone}`}>
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 id="confirm-dialog-title" className="confirm-dialog__title">
                  {state.options.title}
                </h3>
                <p id="confirm-dialog-desc" className="confirm-dialog__desc">
                  {state.options.message}
                </p>
              </div>
            </div>

            <div className="confirm-dialog__actions">
              <button
                ref={cancelBtnRef}
                type="button"
                className="afic-btn afic-btn--ghost"
                onClick={() => handleClose(false)}
              >
                {state.options.cancelLabel || 'Cancelar'}
              </button>
              <button
                type="button"
                className={`afic-btn ${tone === 'danger' ? 'confirm-dialog__btn-danger' : 'afic-btn--primary'}`}
                onClick={() => handleClose(true)}
              >
                {state.options.confirmLabel || 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};
