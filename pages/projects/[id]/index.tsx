import Link from 'next/link';
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function ProjectDetailPage() {
  const router = useRouter();
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    // Prefer router query (client-side navigation).
    if (!!router?.query?.id) {
      const pageID = router.query.id;
      setId(Array.isArray(pageID) ? pageID[0] : String(pageID));

      return;
    }

    // Fallback when router.query is empty (direct navigation to /projects/123
    // served by static server that returns the same index HTML): parse from
    // window.location.pathname.
    if (typeof window !== "undefined") {
      const match = window.location.pathname.match(/\/projects\/([^/]+)/);
      if (match) setId(match[1]);
    }
  }, [router]);

  if (!id) {
    return (
      <div>
        <Link href="/projects">Projects Page</Link>
        <br />
        <h1>Project Detail Page</h1>
        <p>Loading...</p>
      </div>
    );
  }
  
  return (
    <div>
      <Link href="/projects">Projects Page</Link>
      <br />
      <h1>Project Detail Page</h1>
      <p>This is the detail page for project with ID: {id}</p>
    </div>
  );
}