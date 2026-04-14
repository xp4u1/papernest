import ForumEntryCard from "@/components/forum-entry-card";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Search } from "lucide-react";

export default function ForumPage() {
  return (
    <div className="flex gap-15">
      <div className="w-64 flex flex-col gap-5">
        <Button color="primary" className="p-5">
          <p className="">Beitrag erstellen</p>
        </Button>

        <InputGroup className="bg-background">
          <InputGroupInput placeholder="Nach Beiträgen suchen" />
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
        </InputGroup>
      </div>

      <div className="flex-1 flex flex-col gap-5">
        <h1 className="font-bold font-heading text-lg">
          Zuletzt aktive Diskussionen
        </h1>

        <div className="flex flex-col gap-3">
          <ForumEntryCard
            title="Frühlingsbücher"
            accountName="Dorothea"
            ago="vor 8 Minuten"
          ></ForumEntryCard>
          <ForumEntryCard
            title="[Spoiler] Die Bremer Stadtmusikanten - Diskussion "
            accountName="Wilhelm"
            ago="vor 12 Minuten"
          ></ForumEntryCard>
          <ForumEntryCard
            title="[Spoiler] Der Wolf und die sieben jungen Geißlein - Diskussion"
            accountName="Jacob"
            ago="vor 15 Minuten"
          ></ForumEntryCard>
        </div>

        <h1 className="font-bold font-heading text-lg mt-5">
          Neu eröffnete Diskussionen
        </h1>

        <div className="flex flex-col gap-3">
          <ForumEntryCard
            title="Frühlingsbücher"
            accountName="Dorothea"
            ago="vor 8 Minuten"
          ></ForumEntryCard>
          <ForumEntryCard
            title="[Spoiler] Die Bremer Stadtmusikanten - Diskussion "
            accountName="Wilhelm"
            ago="vor 12 Minuten"
          ></ForumEntryCard>
          <ForumEntryCard
            title="[Spoiler] Der Wolf und die sieben jungen Geißlein - Diskussion"
            accountName="Jacob"
            ago="vor 15 Minuten"
          ></ForumEntryCard>
        </div>
      </div>
    </div>
  );
}
