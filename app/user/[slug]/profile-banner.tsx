import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/**
 * Header of a profile page: a banner image with the avatar and name over it.
 *
 * @param name - The username shown next to the avatar.
 * @param profileImage - URL of the avatar; the fallback initial is shown without it.
 * @param backgroundImage - Path of the banner picture.
 */
export default function ProfileBanner({
  name,
  profileImage,
  backgroundImage = "/peter-bryan-library-unsplash.jpg",
}: {
  name: string;
  profileImage?: string;
  backgroundImage?: string;
}) {
  return (
    <div className="relative w-full">
      <div className="relative h-72 w-full overflow-hidden">
        <Image
          src={backgroundImage}
          alt="profile banner"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-zinc-800" />
      </div>

      <div className="relative -mt-36 px-4 md:px-28 pb-6">
        <div className="flex items-end gap-7">
          <Avatar className="size-32 border-4 border-white">
            <AvatarImage src={profileImage} alt={name} />
            <AvatarFallback className="text-3xl">
              {name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="mb-2">
            <h1 className="text-3xl font-bold text-white">{name}</h1>
          </div>
        </div>
      </div>
    </div>
  );
}
