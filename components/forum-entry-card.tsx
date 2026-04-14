import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Link from "next/link";

export default function ForumEntryCard({
  title,
  accountName,
  ago,
}: {
  title: string;
  accountName: string;
  ago: string;
}) {
  return (
    <Card>
      <CardContent>
        <Link href="/forum/test">
          <h1 className="font-heading text-lg">{title}</h1>
        </Link>
      </CardContent>
      <CardFooter className="flex">
        <Avatar size="sm" className="mr-3">
          <AvatarFallback>{accountName.at(0)}</AvatarFallback>
        </Avatar>
        <p>
          <Link href={"/user/test"} className="font-bold text-primary">
            {accountName}
          </Link>{" "}
          hat vor {ago} geantwortet
        </p>
      </CardFooter>
    </Card>
  );
}
