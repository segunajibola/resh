import StoreLayout from "./(store)/layout";
import StoreNotFound from "./(store)/not-found";

/** 404 for URLs that match no route at all — shown inside the normal store chrome. */
export default function NotFound() {
  return (
    <StoreLayout params={Promise.resolve({})}>
      <StoreNotFound />
    </StoreLayout>
  );
}
