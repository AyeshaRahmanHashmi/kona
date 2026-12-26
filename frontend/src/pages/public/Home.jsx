import { Link } from 'react-router-dom';
import RippleDistortion from '@/components/effects/RippleDistortion';
import BookSlider from '@/components/effects/BookSlider';
import Reveal from '@/components/effects/Reveal';
import hero from '@/assets/images/hero.jpg';

const SHELF = [
  { title: 'Deep Work Habits', tag: 'Study notes', color: '#1f6f66' },
  { title: 'The Exam Week Guide', tag: 'Guide', color: '#8a4b6a' },
  { title: 'Reading by Lamplight', tag: 'Essay', color: '#3c5a9a' },
  { title: 'Notes on Focus', tag: 'Essay', color: '#b5762a' },
  { title: 'Flashcard Café', tag: 'Tips', color: '#4c7a3a' },
];

const STEPS = [
  ['Pick your corner', 'Choose a seat on the floor map and the hours you need. Window bar, quiet bench or a table for four.'],
  ['Arrive and settle in', 'Your seat is held for you. Power at every spot, fast Wi-Fi, and tea that never runs out of refills.'],
  ['Pay, print, done', 'Get a printed bill when you leave, and earn points towards a free hour.'],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <RippleDistortion
          src={hero}
          brushSize={150}
          strength={0.2}
          swirl={1}
          rings={4}
          grayscale
          spread={5}
          fade={3}
          spacing={15}
          dispersion={0}
          glint={0}
          tint="#2fb8a6"
          tintAmount={0.3}
          highlightColor="#ffffff"
          trigger="hover"
          clickStrength={2}
          quality="medium"
          enabled
        />
        <div className="container hero-copy"><br></br>
          <span className="pill">Study café · open daily 8 to 22</span>
          <h1 className="fade-up">Your corner, held for you.</h1>
          <p>Kona is a study café where every seat is bookable. Choose your spot on the map and arrive to a lit lamp.</p>
          <div className="row">
            <Link className="btn" to="/book">Book a seat</Link>
            <Link className="btn light" to="/spaces">See the spaces</Link>
          </div>
        </div>
      </section>

<br></br>
      <section className="section">
        <div className="container">
          <Reveal><h2>How Kona works</h2></Reveal>
          <div className="grid">
            {STEPS.map(([t, d], i) => (
              <Reveal key={t} delay={i * 90} className="card tilt">
                <span className="pill">{i + 1}</span>
                <h3 style={{ marginTop: 10 }}>{t}</h3>
                <p className="muted">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <br></br>

      <section className="section">
        <div className="container" style={{ textAlign: 'center' }}>
          <Reveal>
            <h2>Find your corner</h2>
            <p className="lead" style={{ marginInline: 'auto' }}>Members earn points on every hour and can redeem a free one.</p>
            <Link className="btn" to="/memberships">See memberships</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
