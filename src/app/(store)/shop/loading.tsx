import { Skeleton } from "@/components/ui/skeleton";

export default function ShopLoading() {
  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16" aria-busy aria-label="Loading fragrances">
      <Skeleton className="h-3 w-24 rounded-none bg-cream" />
      <Skeleton className="mt-4 h-14 w-80 max-w-full rounded-none bg-cream" />
      <div className="mt-14 grid gap-14 lg:grid-cols-[15rem_1fr]">
        <Skeleton className="hidden h-96 rounded-none bg-cream lg:block" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-3 lg:gap-x-8">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i}>
              <Skeleton className="aspect-4/5 rounded-none bg-cream" />
              <Skeleton className="mt-4 h-3 w-16 rounded-none bg-cream" />
              <Skeleton className="mt-2 h-5 w-32 rounded-none bg-cream" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
