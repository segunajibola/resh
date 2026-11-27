"use client";

import Form from "next/form";
import { Search, X } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const SUGGESTIONS = ["Oud", "Rose", "Vanilla", "Body mist", "RESH"];

/**
 * Search overlay. Submits as a normal GET to /shop?q=… (next/form makes it a
 * client-side navigation), so results are shareable URLs and work without JS.
 */
export function SearchDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label="Search fragrances"
        className="inline-flex size-10 items-center justify-center transition-opacity duration-300 hover:opacity-60"
      >
        <Search className="size-[1.15rem]" strokeWidth={1.5} aria-hidden />
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 w-full max-w-none translate-x-0 translate-y-0 rounded-none border-0 ring-0 border-b border-sand bg-ivory p-0 sm:max-w-none"
      >
        <div className="container-luxe py-10 sm:py-14">
          <div className="flex items-center justify-between">
            <DialogTitle className="eyebrow font-sans font-medium">Search</DialogTitle>
            <DialogClose aria-label="Close search" className="inline-flex size-10 items-center justify-center hover:opacity-60">
              <X className="size-5" strokeWidth={1.5} aria-hidden />
            </DialogClose>
          </div>
          <Form action="/shop" onSubmit={() => setOpen(false)} className="mt-6 flex items-center gap-4 border-b border-charcoal pb-3">
            <Search className="size-5 shrink-0 text-taupe-deep" strokeWidth={1.5} aria-hidden />
            <label htmlFor="site-search" className="sr-only">
              Search by fragrance or brand
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              autoFocus
              autoComplete="off"
              maxLength={80}
              placeholder="Search by fragrance or brand"
              className="w-full bg-transparent font-serif text-2xl outline-none placeholder:text-taupe sm:text-4xl"
            />
          </Form>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-2 text-xs text-taupe-deep">Popular:</span>
            {SUGGESTIONS.map((s) => (
              <Form key={s} action="/shop" onSubmit={() => setOpen(false)}>
                <input type="hidden" name="q" value={s} />
                <button
                  type="submit"
                  className="border border-sand px-3 py-1.5 text-xs transition-colors duration-300 hover:border-charcoal"
                >
                  {s}
                </button>
              </Form>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
