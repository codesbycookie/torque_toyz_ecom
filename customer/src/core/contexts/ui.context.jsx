import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

const UIContext = createContext();

export const useUI = () => {
  const ctx = useContext(UIContext);
  if (!ctx) {
    if (import.meta.env.DEV) {
      return {
        openModal: () => {},
        closeModal: () => {},
      };
    }
    throw new Error('useUI must be used inside <UIProvider>');
  }
  return ctx;
};

export const UIProvider = ({ children }) => {
  const [modalStack, setModalStack] = useState([]);
  const idCounter = useRef(0);

  const openModal = useCallback((type, props = {}) => {
    let component;
    if (typeof type === 'function') {
      component = type;
    } else if (typeof type === 'object' && type?.component) {
      component = type.component;
    } else {
      toast.error('Invalid modal type: expected a component.');
      return;
    }
    const id = ++idCounter.current;
    setModalStack((prev) => [...prev, { id, component, props }]);
    return id;
  }, []);

  const closeModalById = useCallback((id) => {
    setModalStack((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.props?.onClose) target.props.onClose();
      return prev.filter((m) => m.id !== id);
    });
  }, []);

  const closeModal = useCallback(() => {
    setModalStack((prev) => {
      if (!prev.length) return prev;
      const top = prev[prev.length - 1];
      if (top.props?.onClose) top.props.onClose();
      return prev.slice(0, -1);
    });
  }, []);

  const clearModals = useCallback(() => {
    setModalStack([]);
  }, []);

  const ModalStackRenderer = () =>
    modalStack.map((modal) => {
      const ModalContent = modal.component;
      const safeProps = modal.props && typeof modal.props === 'object' ? modal.props : {};

      if (ModalContent.fullscreen) {
        return (
          <ModalContent
            key={modal.id}
            {...safeProps}
            closeModal={() => closeModalById(modal.id)}
          />
        );
      }

      return (
        <Dialog
          key={modal.id}
          open
          onOpenChange={(open) => {
            if (!open) closeModalById(modal.id);
          }}
        >
          <ScrollArea>
            <ModalContent {...safeProps} closeModal={() => closeModalById(modal.id)} />
          </ScrollArea>
        </Dialog>
      );
    });

  const value = {
    openModal,
    closeModal,
    clearModals,
  };

  return (
    <UIContext.Provider value={value}>
      {children}
      {ModalStackRenderer()}
    </UIContext.Provider>
  );
};
