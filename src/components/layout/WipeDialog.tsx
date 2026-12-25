import { Trash2 } from "lucide-react";
import { useUI } from "../../store/ui";
import { wipeAllData } from "../../store/cvStore";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { toast } from "../../store/toast";

export function WipeDialog() {
  const open = useUI((s) => s.dialog === "wipe");
  const close = useUI((s) => s.close);
  return (
    <Modal
      open={open}
      onClose={close}
      size="sm"
      icon={<Trash2 className="h-5 w-5" />}
      title="Wipe all your data?"
      description="This removes everything you've entered from this browser. It can't be undone. Download a .json save first if you might want it back."
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              wipeAllData();
              close();
              toast({ tone: "success", title: "All data wiped", description: "Nothing is stored on this device anymore." });
            }}
          >
            Wipe everything
          </Button>
        </>
      }
    />
  );
}
