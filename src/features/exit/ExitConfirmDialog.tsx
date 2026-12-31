import { ConfirmDialog } from "../../components/ui";

interface ExitConfirmDialogProps {
  open: boolean;
  onStay: () => void;
  onExit: () => void;
}

export function ExitConfirmDialog({ open, onStay, onExit }: ExitConfirmDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title="Leave PocketGuard?"
      message="Are you sure you want to leave PocketGuard?"
      cancelLabel="Stay"
      confirmLabel="Exit"
      destructive
      icon="exit"
      onCancel={onStay}
      onConfirm={onExit}
    />
  );
}
