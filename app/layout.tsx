import type { Metadata } from "next";
import { Inter, Roboto_Slab } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOutIcon, SettingsIcon, UserIcon } from "lucide-react";

const robotoSlabHeading = Roboto_Slab({
  subsets: ["latin"],
  variable: "--font-heading",
});

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Papernest",
  description: "Lorem ipsum dolor sit amet",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("font-sans", inter.variable, robotoSlabHeading.variable)}
    >
      <body className="antialiased min-h-screen flex flex-col">
        <nav className="flex justify-between items-center p-4 border-b-2 border-foreground/10 text-sm">
          <h1 className="text-xl font-bold font-heading">
            <Link href={"/home"}>Papernest</Link>
          </h1>
          <div className="flex gap-6">
            <Link href="/home">Home</Link>
            <Link href="/profile">Profil</Link>
            <Link href="/bookshelf">Bücher</Link>
            <Link href="/forum">Forum</Link>
          </div>
          <div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Avatar>
                  {/* todo: add profile image from oauth provider here */}
                  <AvatarImage src=""></AvatarImage>
                  <AvatarFallback>PH</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <UserIcon />
                  Profil
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <SettingsIcon />
                  Einstellungen
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">
                  <LogOutIcon />
                  Abmelden
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </nav>
        <div className="flex-1 bg-zinc-50 dark:bg-black px-28 py-10">
          {children}
        </div>
      </body>
    </html>
  );
}
