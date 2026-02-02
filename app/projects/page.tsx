import Link from 'next/link';

export const metadata = {
  title: 'Projects Page',
  description: 'This is the projects page of the Next.js application.',
};

export default function ProjectsPage() {
  const projects = Array.from({ length: 5 }, (_, index) => index + 1)

  return (
    <div>
      <Link href="/home">Go to Homepage</Link>
      <br />
      <h1>Projects Page</h1>
      <ul>
        {projects.map((project) => (
          <li key={project}>
            <Link href={`/projects/${project}`}>Project ID: {project}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
