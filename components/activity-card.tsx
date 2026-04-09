import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Image from "next/image";
import Link from "next/link";
import { ReactNode } from "react";

export default function ActivityCard({
  bookImage,
  accountName,
  ago,
  children,
}: {
  bookImage: string;
  accountName: string;
  ago: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex gap-6 items-stretch">
          <div className="">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={bookImage} alt="book cover" className="max-h-32 w-auto" />
          </div>
          <div className="flex flex-row w-full">
            <div className="flex-1 flex flex-col gap-2 justify-center">
              <Link className="text-primary" href="/user/test">
                {accountName}
              </Link>

              {children}

              <Link href="/user/test">
                <Avatar>
                  <AvatarFallback>{accountName.at(0)}</AvatarFallback>
                </Avatar>
              </Link>
            </div>
            <div>
              <p className="text-muted-foreground">{ago}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
