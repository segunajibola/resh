import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-luxe flex flex-col items-center py-32 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 text-5xl sm:text-7xl">This scent has faded.</h1>
      <p className="mt-6 max-w-md text-sm text-taupe-deep">
        The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s find you something beautiful instead.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Button asChild variant="luxe" size="xl">
          <Link href="/shop">Shop fragrances</Link>
        </Button>
        <Button asChild variant="luxe-outline" size="xl">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
