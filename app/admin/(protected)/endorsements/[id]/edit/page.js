import { notFound } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";
import EndorsementForm from "@/components/EndorsementForm";
import { getEndorsement } from "@/lib/endorsements";
import { deleteEndorsementAction, updateEndorsementAction } from "../../actions";

export const dynamic = "force-dynamic";

export default async function EditEndorsementPage({ params }) {
  const { id } = await params;
  const endorsement = await getEndorsement(id);
  if (!endorsement) notFound();

  return (
    <div className="w-full max-w-lg px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">Edit message</h1>
        <EndorsementForm
          action={updateEndorsementAction.bind(null, endorsement.id)}
          endorsement={endorsement}
          submitLabel="Save changes"
        />
        <form action={deleteEndorsementAction} className="mt-4 border-t border-border pt-4">
          <input type="hidden" name="id" value={endorsement.id} />
          <DeleteButton
            confirmMessage={`Delete the message from ${endorsement.name}? This can't be undone.`}
            className="text-sm font-medium text-red-600 hover:underline dark:text-red-400"
          >
            Delete this message
          </DeleteButton>
        </form>
      </div>
    </div>
  );
}
