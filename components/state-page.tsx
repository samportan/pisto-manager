"use client";

import * as React from "react";

import { PistoLogo } from "@/components/pisto-logo";

/** One shape for every page that is not a normal screen: what happened, what is safe, what to do. */
export function StatePage({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-12">
      <PistoLogo size={44} />
      <h1 className="mt-6 text-3xl leading-tight text-balance">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-pretty text-muted-foreground">{body}</p>
      <div className="mt-8 flex flex-col gap-2 sm:flex-row">{children}</div>
    </div>
  );
}
