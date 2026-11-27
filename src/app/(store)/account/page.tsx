import { requireUser } from "@/lib/auth";
import { FormMessage } from "@/components/forms/form-message";
import { ProfileForm } from "@/components/account/profile-form";

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await requireUser();
  const { password } = await searchParams;

  return (
    <section aria-labelledby="profile-heading" className="max-w-xl">
      <h2 id="profile-heading" className="text-3xl">
        Profile
      </h2>
      <p className="mt-2 text-sm text-taupe-deep">Used to pre-fill checkout and to contact you about orders.</p>
      {password === "updated" && <FormMessage className="mt-6" state={{ status: "success", message: "Your password has been updated." }} />}
      <ProfileForm email={user.email} fullName={user.fullName ?? ""} phone={user.phone ?? ""} />
    </section>
  );
}
