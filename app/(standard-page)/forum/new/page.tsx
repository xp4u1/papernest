import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Form from "next/form";
import { createPost } from "./actions";

export default function NewPostPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Beitrag erstellen</h1>

      <Form action={createPost} className="flex flex-col gap-5">
        <Input name="title" placeholder="Titel" className="bg-background" />

        <Textarea
          rows={6}
          name="content"
          placeholder="Beitragstext"
          className="bg-background"
        ></Textarea>

        <div className="flex w-full justify-end">
          <Button color="primary">Posten</Button>
        </div>
      </Form>
    </div>
  );
}
