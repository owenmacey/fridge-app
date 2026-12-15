import { Suspense } from "react";
import { SiteHeader } from "@/app/components/ui";
import { getPastNames } from "@/app/items/past-names";
import { ScanForm } from "./scan-form";

// The frame is static and loads instantly; only the name suggestions
// depend on who's logged in. The proxy already sends logged-out visitors
// to /login, and the server actions check again.
export default function ScanPage() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pb-16 md:px-7">
      <SiteHeader />
      <h1 className="mt-2.5 mb-2 font-label text-[30px] leading-none font-bold tracking-wide md:mt-6">
        Scan receipt
      </h1>
      <p className="mb-5 text-muted">Get the whole receipt in the photo, flat and in good light.</p>
      {/* Works straight away; your own past names (for the review
          screen's suggestions) arrive a moment later, as on the home page. */}
      <Suspense fallback={<ScanForm />}>
        <ScanFormWithHistory />
      </Suspense>
    </div>
  );
}

async function ScanFormWithHistory() {
  return <ScanForm pastNames={await getPastNames()} />;
}
