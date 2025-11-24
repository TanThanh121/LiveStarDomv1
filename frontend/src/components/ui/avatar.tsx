import * as React from "react"
import { cn } from "@/lib/utils"

function Avatar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("inline-flex size-8 items-center justify-center overflow-hidden rounded-full border", className)}
      {...props}
    />
  )
}

export { Avatar }

