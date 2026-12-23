import { useTheme } from "next-themes";
import { useEffect } from "react";
import { Toaster as Sonner, toast, useSonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const { toasts } = useSonner();

  useEffect(() => {
    // Retire older messages, not just their visible stack, so they cannot
    // reappear when the newest message is dismissed or expires.
    const active = new Set(toast.getToasts().map(item => item.id));
    const latest = toasts.find(item => active.has(item.id));
    if (!latest) return;
    for (const item of toasts) {
      if (item.id !== latest.id && active.has(item.id)) toast.dismiss(item.id);
    }
  }, [toasts]);

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
      position="bottom-right"
      visibleToasts={1}
      closeButton
    />
  );
};

export { Toaster, toast };
