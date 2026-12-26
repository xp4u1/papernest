import { db } from "@/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { or, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { AddFriendForm } from "./add-friend-form";
import { FriendActions } from "./friend-actions";

/**
 * Friends page (`/friends`): add a friend by username, the incoming and sent
 * requests, and the accepted friends. Signed-out visitors are sent to `/login`.
 */
export default async function FriendsPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.session) {
    redirect("/login");
  }

  const me = session.user.id;

  const friendships = await db.query.friendship.findMany({
    where: (friendship) =>
      or(eq(friendship.requesterId, me), eq(friendship.addresseeId, me)),
    with: {
      requester: { columns: { id: true, username: true, image: true } },
      addressee: { columns: { id: true, username: true, image: true } },
    },
  });

  const rows = friendships.map((friendship) => ({
    id: friendship.id,
    status: friendship.status,
    incoming: friendship.addresseeId === me,
    other:
      friendship.requesterId === me
        ? friendship.addressee
        : friendship.requester,
  }));

  const pending = [
    {
      title: "Eingehende Anfragen",
      items: rows.filter(
        (friendship) => friendship.status === "pending" && friendship.incoming,
      ),
      removeLabel: "Ablehnen",
      canAccept: true,
    },
    {
      title: "Gesendete Anfragen",
      items: rows.filter(
        (friendship) => friendship.status === "pending" && !friendship.incoming,
      ),
      removeLabel: "Zurückziehen",
    },
  ];
  const friends = rows.filter((friendship) => friendship.status === "accepted");

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-15">
      <div className="flex flex-col w-full gap-10">
        <h1 className="font-bold font-heading text-2xl">Freunde</h1>

        <div className="flex flex-col gap-3">
          <AddFriendForm />
        </div>

        {pending.map((section) => (
          <section key={section.title} className="flex flex-col gap-3">
            <h2 className="font-bold font-heading text-lg">{section.title}</h2>
            {section.items.length === 0 && (
              <p className="text-sm text-muted-foreground">Keine Einträge</p>
            )}
            {section.items.map((item) => (
              <FriendRow key={item.id} user={item.other}>
                <FriendActions
                  friendshipId={item.id}
                  canAccept={section.canAccept}
                  removeLabel={section.removeLabel}
                />
              </FriendRow>
            ))}
          </section>
        ))}
      </div>

      <section className="flex flex-col gap-3 lg:max-w-lg lg:min-w-96">
        <h2 className="font-bold font-heading text-lg">Meine Freunde</h2>
        <Card>
          <CardContent className="flex flex-col gap-3">
            {friends.length === 0 && (
              <p className="text-sm text-muted-foreground">Keine Einträge</p>
            )}
            {friends.map((item) => (
              <FriendRow key={item.id} user={item.other}>
                <FriendActions friendshipId={item.id} removeLabel="Entfernen" />
              </FriendRow>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

/** One person in a friends list: avatar and username linking to the profile, with the row's actions on the right. */
function FriendRow({
  user,
  children,
}: {
  user: { username: string; image: string | null };
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <Link href={`/user/${user.username}`} className="flex items-center gap-3">
        <Avatar>
          <AvatarImage src={user.image ?? ""} />
          <AvatarFallback>{user.username.at(0)?.toUpperCase()}</AvatarFallback>
        </Avatar>
        {user.username}
      </Link>
      {children}
    </div>
  );
}
