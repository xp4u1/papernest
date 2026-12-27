import type { Metadata } from "next";
import { Inter, Roboto_Slab } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Link from "next/link";
import NavbarProfileAvatar from "@/components/navbar-profile-avatar";
import NavbarModLink from "@/components/navbar-mod-link";
import NavbarSearch from "@/components/navbar-search";

/** Serif font for headings; exposed as the `--font-heading` CSS variable. */
const robotoSlabHeading = Roboto_Slab({
  subsets: ["latin"],
  variable: "--font-heading",
});

/** Sans-serif font for body text; exposed as the `--font-sans` CSS variable. */
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

/** Page metadata for the browser tab and search engines. */
export const metadata: Metadata = {
  title: "Papernest",
  description:
    "Bücher verwalten, bewerten und mit anderen Lesern im Forum diskutieren.",
};

/**
 * Root layout around every page: fonts, the top navigation bar, and the page
 * content. Client-side navigation keeps this shell mounted between pages.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      className={cn("font-sans", inter.variable, robotoSlabHeading.variable)}
    >
      <body className="antialiased min-h-screen flex flex-col">
        <nav className="flex flex-wrap justify-between items-center gap-x-4 gap-y-3 p-4 border-b-2 border-foreground/10 text-sm">
          <h1 className="hidden sm:block text-xl font-bold font-heading">
            <Link href="/home">Papernest</Link>
          </h1>
          <div className="flex flex-wrap gap-x-6 gap-y-2 items-center">
            <Link href="/home">Home</Link>
            <Link href="/user">Profil</Link>
            <Link href="/bookshelf">Bücher</Link>
            <Link href="/forum">Forum</Link>
            <NavbarModLink />
            <NavbarSearch />
          </div>
          <NavbarProfileAvatar />
        </nav>
        <div className="flex-1 bg-zinc-50 dark:bg-black">{children}</div>
        <footer className="flex gap-6 justify-center p-4 border-t-2 border-foreground/10 text-xs">
          <Link href="/imprint">Impressum</Link>
          <Link href="/privacy">Datenschutz</Link>
        </footer>
      </body>
    </html>
  );
}
