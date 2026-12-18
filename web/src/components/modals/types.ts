import type { AppState } from "@/lib/types";

export type ToastType = "success" | "error" | "info";

export type ModalBaseProps = {
  state: AppState;
  reload: (silent?: boolean) => Promise<void>;
  closeModal: () => void;
  toast: (msg: string, type?: ToastType) => void;
};
