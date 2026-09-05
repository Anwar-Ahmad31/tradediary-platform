import { redirect } from "next/navigation";

// Visiting the root URL ("/") redirects straight to the dashboard.
// Later, this will instead show the public marketing/landing page,
// and only logged-in users will be redirected to /dashboard.
export default function Home() {
  redirect("/dashboard");
}