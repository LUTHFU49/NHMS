import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, MapPinned, FileCheck2, Users, ClipboardCheck, Lock } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "How verification works — NHHMS" },
      { name: "description", content: "How NHHMS verifies listings, protects tenants, and holds landlords accountable across Nyeri County." },
      { property: "og:title", content: "How verification works — NHHMS" },
      { property: "og:description", content: "How NHHMS verifies listings, protects tenants, and holds landlords accountable." },
    ],
  }),
  component: AboutPage,
});

const steps = [
  { icon: FileCheck2, title: "Landlord submits", desc: "Property details, house code, GPS location, amenities, and photos are entered by a registered landlord." },
  { icon: ClipboardCheck, title: "County inspector reviews", desc: "A regional admin or auditor physically visits the site, confirms details, and uploads verification photos." },
  { icon: ShieldCheck, title: "Listing goes live", desc: "Only listings with a completed on-site inspection are shown publicly. Duplicates are blocked at the database level." },
  { icon: Users, title: "Bookings & viewings", desc: "House hunters and prospective tenants request viewings through the platform — every interaction is logged." },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">How verification works</h1>
        <p className="mt-4 text-lg text-muted-foreground">NHHMS exists because house hunters in Nyeri deserve honest listings. Here's how we make sure every property you see is real, available, and priced as advertised.</p>

        <div className="mt-12 grid gap-4">
          {steps.map((s, i) => (
            <Card key={s.title}>
              <CardContent className="p-6 flex gap-4 items-start">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><s.icon className="h-5 w-5" /></div>
                <div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Step {i + 1}</div>
                  <h3 className="text-lg font-semibold mt-0.5">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-16 grid sm:grid-cols-2 gap-4">
          <Card><CardContent className="p-6">
            <MapPinned className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">Nyeri-first</h3>
            <p className="mt-1 text-sm text-muted-foreground">Every estate — King'ong'o, Ruring'u, Majengo, Skuta, Kamakwa, Nyeri Town — is mapped locally.</p>
          </CardContent></Card>
          <Card><CardContent className="p-6">
            <Lock className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">Accountable & auditable</h3>
            <p className="mt-1 text-sm text-muted-foreground">Actions are logged. Records are archived, never permanently deleted. Auditors have read-only oversight.</p>
          </CardContent></Card>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
