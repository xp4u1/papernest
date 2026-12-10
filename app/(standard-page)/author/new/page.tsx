import { auth } from "@/lib/auth";
import { toAuthorFormValues } from "@/lib/author-editor";
import { isCommunityMod } from "@/lib/community-mod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AuthorEditorForm from "../author-editor-form";

/**
 * Creates an author by hand. Only community moderators may open this page.
 * With `returnTo` (a book editor address), the moderator is sent back there
 * after the author is saved.
 */
export default async function NewAuthorPage({
  searchParams,
}: {
  searchParams?: Promise<{ returnTo?: string | string[] }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    redirect("/bookshelf");
  }

  const { returnTo: returnToParam } = (await searchParams) ?? {};
  const returnTo = Array.isArray(returnToParam)
    ? returnToParam[0]
    : returnToParam;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Autor anlegen</h1>

      <AuthorEditorForm
        defaults={toAuthorFormValues(null)}
        returnTo={returnTo ?? null}
      />
    </div>
  );
}
