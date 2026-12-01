import { useEffect, useRef, type ReactNode } from "react";
export function StudioDialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="cs-dialog"
      onCancel={onClose}
      aria-label={title}
    >
      <header>
        <h2>{title}</h2>
        <button aria-label="Fechar diálogo" onClick={onClose}>
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
