import EndorsementForm from "@/components/EndorsementForm";
import { createEndorsementAction } from "../actions";

export default function NewEndorsementPage() {
  return (
    <div className="w-full max-w-lg px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">Add message</h1>
        <EndorsementForm action={createEndorsementAction} submitLabel="Create message" />
      </div>
    </div>
  );
}
