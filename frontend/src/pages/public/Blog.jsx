import PageHead from '@/components/ui/PageHead';

const posts = [
  {
    id: 1,
    title: 'How to Build a Study Routine That Sticks',
    excerpt:
      'Small, repeatable blocks beat marathon sessions. Here is a simple weekly framework you can start tomorrow.',
    date: 'March 12, 2025',
    tag: 'Study Tips',
    readTime: '4 min read',
  },
  {
    id: 2,
    title: 'Exam Week: A Calm Plan for a Stressful Time',
    excerpt:
      'A day-by-day approach to revision, sleep, and breaks so you walk into the exam room steady.',
    date: 'March 5, 2025',
    tag: 'Exams',
    readTime: '6 min read',
  },
  {
    id: 3,
    title: 'What We Changed at the Café This Month',
    excerpt:
      'New quiet zone hours, upgraded Wi-Fi, and a small change to the booking policy.',
    date: 'February 27, 2025',
    tag: 'News',
    readTime: '2 min read',
  },
  {
    id: 4,
    title: 'Deep Work in a Shared Space',
    excerpt:
      'How to protect long stretches of focus when you are surrounded by other people doing the same.',
    date: 'February 18, 2025',
    tag: 'Productivity',
    readTime: '5 min read',
  },
  {
    id: 5,
    title: 'Choosing the Right Seat for the Task',
    excerpt:
      'Corner booth, window bar, or shared table — each has a different effect on how you work.',
    date: 'February 9, 2025',
    tag: 'Workspace',
    readTime: '3 min read',
  },
  {
    id: 6,
    title: 'A Short Guide to Booking Without Stress',
    excerpt:
      'Peak hours, cancellations, and how to reserve the seat you actually want.',
    date: 'January 30, 2025',
    tag: 'Guides',
    readTime: '3 min read',
  },
];

export default function Blog() {
  return (
    <div className="container page">
      <PageHead
        title="Blog"
        lead="Notes on focus, study routines, and what's happening at the café."
      />

      <div className="grid">
        {posts.map((post) => (
          <article key={post.id} className="card tilt">
            <span className="pill">{post.tag}</span>
            <h3 style={{ marginTop: '0.75rem' }}>{post.title}</h3>
            <p className="muted">{post.excerpt}</p>
            <div className="muted" style={{ fontSize: '0.82rem', marginTop: '0.75rem' }}>
              {post.date} · {post.readTime}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}