import * as React from "react";
import { cn } from "@/lib/utils";

function Avatar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "inline-flex size-8 items-center justify-center overflow-hidden rounded-full border",
        className
      )}
      {...props}
    />
  );
}

function AvatarImage({ className, alt = "", src, ...props }: React.ComponentProps<"img">) {
  if (!src) return null;
  return (
    <img className={cn("h-full w-full object-cover", className)} alt={alt} src={src} {...props} />
  );
}

function AvatarFallback({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex h-full w-full items-center justify-center bg-muted",
        className
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarImage, AvatarFallback };
