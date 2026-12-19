"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Search } from "lucide-react";

/** Navbar search button that opens a dialog; submitting it goes to `/search?q=…`. */
export default function NavbarSearch() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Suchen">
          <Search size={18} />
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogTitle>Suche</DialogTitle>
        <form action="/search" method="get">
          <InputGroup className="bg-background">
            <InputGroupInput
              name="q"
              placeholder="Suche nach Büchern oder Beiträgen"
              autoFocus
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                type="submit"
                aria-label="Suchen"
              >
                <Search />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
