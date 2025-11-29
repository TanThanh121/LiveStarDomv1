import * as React from "react";
import { cn } from "@/lib/utils";
import Image from "next/image";

function Avatar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "inline-flex size-8 items-center justify-center overflow-hidden rounded-full border relative",
        className
      )}
      {...props}
    />
  );
}

function AvatarImage({ className, alt = "", src }: { className?: string; alt?: string; src?: string }) {
  if (!src) return null;
  const s = src.trim();
  if (!s) return null;
  const isHttp = s.startsWith("http://") || s.startsWith("https://");
  const isData = s.startsWith("data:");
  const isRoot = s.startsWith("/");
  const isBlob = s.startsWith("blob:");
  if (isBlob) return null;
  const normalized = isHttp || isData || isRoot ? s : `/${s}`;
  return (
    <Image fill sizes="100%" className={cn("object-cover", className)} alt={alt} src={normalized} unoptimized />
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
