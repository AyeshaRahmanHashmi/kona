import { useFetch } from '@/hooks/useFetch';
import Reveal from '@/components/effects/Reveal';
import BookSlider from '@/components/effects/BookSlider';

const COLORS = ['#1f6f66', '#8a4b6a', '#3c5a9a', '#b5762a', '#4c7a3a', '#6a4b9a'];

export default function PostList() {
  const { data, loading, error } = useFetch('/posts?sort=id&order=desc&limit=30');
  if (loading) return <p className="muted">Loading posts…</p>;
  if (error) return <p className="err">{error.message}</p>;
  const posts = data.data;
  const books = posts.map((p, i) => ({ title: p.title, tag: 'Kona blog', color: COLORS[i % COLORS.length] }));
  return (
    <>
      {books.length > 0 && <BookSlider items={books} />}
      <div className="grid" style={{ marginTop: 30 }}>
        {posts.map((p, i) => (
          <Reveal key={p.id} delay={i * 50} className="card tilt">
            <h3>{p.title}</h3>
            <p className="muted">{p.body}</p>
          </Reveal>
        ))}
      </div>
    </>
  );
}
