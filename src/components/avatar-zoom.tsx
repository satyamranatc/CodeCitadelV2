"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "./icons";
import { Avatar, cx } from "./ui";

/** Renders an Avatar that enlarges in a clean lightbox when clicked (whenever a photo is present). */
export function AvatarZoom({
  name,
  photo,
  className = "size-9 text-sm",
  ringClassName,
}: {
  name: string;
  photo?: string;
  className?: string;
  ringClassName?: string;
}) {
  const avatar = <Avatar name={name} photo={photo} className={className} />;
  if (!photo) {
    return ringClassName ? <span className={ringClassName}>{avatar}</span> : avatar;
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={`View ${name}'s photo`}
          title={`View ${name}'s photo`}
          className={cx(
            "shrink-0 cursor-zoom-in rounded-full transition-transform hover:scale-[1.03] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            ringClassName
          )}
        >
          {avatar}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="veil fixed inset-0 z-50 bg-black/75 backdrop-blur-xs" />
        <Dialog.Content className="veil fixed top-1/2 left-1/2 z-50 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 outline-none">
          <Dialog.Title className="sr-only">{name}&rsquo;s profile photo</Dialog.Title>
          <Dialog.Close
            aria-label="Close photo"
            className="grid size-10 cursor-pointer place-items-center self-end rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
          >
            <X className="size-5" aria-hidden />
          </Dialog.Close>
          {/* eslint-disable-next-line @next/next/no-img-element -- user profile photo from any configured host */}
          <img
            src={photo}
            alt={name}
            className="size-72 rounded-full object-cover shadow-2xl ring-4 ring-white/15 sm:size-96"
          />
          <p className="rounded-full bg-black/50 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm">{name}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
