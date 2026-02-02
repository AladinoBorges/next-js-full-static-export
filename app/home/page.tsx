
import Link from 'next/link';
import styles from "../page.module.css";

export const metadata = {
  title: 'Home Page',
  description: 'This is the home page of the Next.js application.',
};

export default function HomePage() {
  const users = Array.from({ length: 20 }, (_, index) => index + 1);

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <Link href="/legacy">Go to Legacy Page</Link>
        <Link href="/projects">Go to Projects Page</Link>

        <br />
        <h1>Users</h1>
        {users.map((id) => (
          <Link href={`/users/${id}`}>Go to User Detail Page with ID {id < 10 ? `0${id}` : id}</Link>
        ))}
      </main>
    </div>
  );
}
