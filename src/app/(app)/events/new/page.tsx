import { CreateEventWizard } from "@/components/events/CreateEventWizard";
import { requireSession } from "@/lib/rbac";

export default async function NewEventPage() {
  await requireSession();
  return <CreateEventWizard />;
}
