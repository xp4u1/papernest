import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Reply } from "lucide-react";
import Link from "next/link";

export default function ForumPostPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">
        [Spoiler] Der Wolf und die sieben jungen Geißlein - Diskussion
      </h1>

      <Card>
        <CardHeader>
          <div className="flex-1 flex gap-3 items-center">
            <Link href="/user/test">
              <Avatar>
                <AvatarFallback>J</AvatarFallback>
              </Avatar>
            </Link>

            <Link className="text-primary" href="/user/test">
              Jacob
            </Link>

            <div className="flex-1" />

            <p className="text-muted-foreground end">vor 15 min</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p>
            Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam
            nonumy eirmod tempor invidunt ut labore et dolore magna aliquyam
            erat, sed diam voluptua. At vero eos et accusam et justo duo dolores
            et ea rebum. Stet clita kasd gubergren, no sea takimata sanctus est
            Lorem ipsum dolor sit amet. Lorem ipsum dolor sit amet, consetetur
            sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut labore
            et dolore magna aliquyam erat, sed diam voluptua. At vero eos et
            accusam et justo duo dolores et ea rebum. Stet clita kasd gubergren,
            no sea takimata sanctus est Lorem ipsum dolor sit amet. Lorem ipsum
            dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod
            tempor invidunt ut labore et dolore magna aliquyam erat, sed diam
            voluptua. At vero eos et accusam et justo duo dolores et ea rebum.
            Stet clita kasd gubergren, no sea takimata sanctus est Lorem ipsum
            dolor sit amet.
          </p>
          <p>
            Duis autem vel eum iriure dolor in hendrerit in vulputate velit esse
            molestie consequat, vel illum dolore eu feugiat nulla facilisis at
            vero eros et accumsan et iusto odio dignissim qui blandit praesent
            luptatum zzril delenit augue duis dolore te feugait nulla facilisi.
            Lorem ipsum dolor sit amet, consectetuer
          </p>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button color="primary">Kommentieren</Button>
        </CardFooter>
      </Card>

      <h1 className="font-bold font-heading text-lg mt-10">Antworten</h1>

      <Card>
        <CardHeader>
          <div className="flex-1 flex gap-3 items-center">
            <Link href="/user/test">
              <Avatar>
                <AvatarFallback>W</AvatarFallback>
              </Avatar>
            </Link>

            <Link className="text-primary" href="/user/test">
              Wilhelm
            </Link>

            <p className="text-muted-foreground end">vor 10 min</p>

            <div className="flex-1" />

            <Button variant="ghost">
              <Reply />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p>Lorem ipsum dolor, sit amet consectetur adipisicing elit.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div className="flex-1 flex gap-3 items-center">
            <Link href="/user/test">
              <Avatar>
                <AvatarFallback>J</AvatarFallback>
              </Avatar>
            </Link>

            <Link className="text-primary" href="/user/test">
              Jacob
            </Link>

            <p className="text-muted-foreground end">vor 11 min</p>

            <div className="flex-1" />

            <Button variant="ghost">
              <Reply />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p>Lorem ipsum dolor, sit amet consectetur adipisicing elit.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div className="flex-1 flex gap-3 items-center">
            <Link href="/user/test">
              <Avatar>
                <AvatarFallback>D</AvatarFallback>
              </Avatar>
            </Link>

            <Link className="text-primary" href="/user/test">
              Dorothea
            </Link>

            <p className="text-muted-foreground end">vor 13 min</p>

            <div className="flex-1" />

            <Button variant="ghost">
              <Reply />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p>Lorem ipsum dolor, sit amet consectetur adipisicing elit.</p>
        </CardContent>
      </Card>
    </div>
  );
}
