import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Streak } from "@/lib/streak";
import { getLevelTitle } from "@/lib/level-titles";
import type { LevelInfo } from "@/lib/xp";
import { Award, BookCheck, Flame } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Stat slot with a dash, for stats that are not implemented yet (e.g. badges). */
function StatPlaceholder({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-muted-foreground">{icon}</span>
      <p className="font-bold text-sm">–</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}

/**
 * Profile summary card: avatar, level with XP progress bar and title, reading
 * streak, and number of books read.
 *
 * @param showProfileButton - Adds a "Zum Profil" link to the user's profile page.
 */
export default function XpStatsCard({
  username,
  image,
  levelInfo,
  streak,
  booksRead,
  showProfileButton = false,
}: {
  username: string;
  image: string | null | undefined;
  levelInfo: LevelInfo;
  streak: Streak;
  booksRead: number;
  showProfileButton?: boolean;
}) {
  const progress = (levelInfo.xpIntoLevel / levelInfo.xpForNext) * 100;
  const levelTitle = getLevelTitle(levelInfo.level);

  return (
    <Card>
      <CardContent className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarFallback>{username.at(0)?.toUpperCase()}</AvatarFallback>
            <AvatarImage src={image ?? undefined} />
          </Avatar>

          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <p className="font-heading text-lg">{username}</p>
                <p className="text-muted-foreground text-sm">
                  {levelTitle.emoji} {levelTitle.title}
                </p>
              </div>
              {showProfileButton && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={"/user/" + username}>Zum Profil</Link>
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <p>Level {levelInfo.level}</p>
              <div className="h-2 flex-1 bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="font-bold">
                {levelInfo.xpIntoLevel}/{levelInfo.xpForNext} XP
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-around">
          <div className="flex flex-col items-center gap-1">
            <span className="text-muted-foreground">
              <Flame className="size-5" />
            </span>
            <p className="font-bold text-sm">{streak.current}</p>
            <p className="text-muted-foreground">Lese-Streak</p>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-muted-foreground">
              <BookCheck className="size-5" />
            </span>
            <p className="font-bold text-sm">{booksRead}</p>
            <p className="text-muted-foreground">Gelesene Bücher</p>
          </div>
          <StatPlaceholder icon={<Award className="size-5" />} label="Badges" />
        </div>
      </CardContent>
    </Card>
  );
}
