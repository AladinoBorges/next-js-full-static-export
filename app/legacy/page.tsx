import Link from 'next/link';

export const metadata = {
  title: 'Legacy Page',
  description: 'This is a legacy page in the Next.js application.',
};

export default function LegacyPage() {
  return (
    <div>
      <Link href="/home">Homepage</Link>
      <br />
      <h1>Legacy Page</h1>
      <p>This is a legacy page in the application.</p>
    </div>
  );
}
