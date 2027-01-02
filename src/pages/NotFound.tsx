import { Link } from "react-router-dom";

import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-page px-6 py-24 text-center md:px-12">
      <SEO title="Page not found | UniqueBrains" noindex />
      <h1 className="text-3xl font-bold">Page not found</h1>
      <Button asChild size="pill" className="mt-6">
        <Link to="/">Back to Home</Link>
      </Button>
    </div>
  );
}
