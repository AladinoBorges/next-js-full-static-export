import Link from 'next/link'

export function generateStaticParams() {
  // Ensure that the catch-all route includes the root path
  return [
    {
      slug: [
        '',
      ],
    },
  ]
}

export default function CatchAll() {
  return (
    <div>
      <h1>Catch-All Page</h1>
      <p>This is the catch-all page for unmatched routes.</p>

      <br />
      <Link href="/home">Go to Homepage</Link>
    </div>
  )
}
