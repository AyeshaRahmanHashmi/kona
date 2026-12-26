import { lazy, Suspense } from 'react';
import PageHead from '@/components/ui/PageHead';
import Reveal from '@/components/effects/Reveal';
import front from '@/assets/images/card-front.png';
import back from '@/assets/images/card-back.png';
import band from '@/assets/images/band.png';


// three.js only downloads on this page.
const Lanyard = lazy(() => import('@/components/effects/Lanyard'));

export default function About() {
  return (
    <div className="container page">
      <PageHead title="About Kona" />
      <div className="about-grid">
        <Reveal>
          <p className="lead">Kona is the Urdu word for corner, and a corner is what a good study spot gives you: a place that is yours for a few hours.</p>
          <p>We started Kona because good study spots are hard to find and harder to keep. Every seat here is bookable, every table has power, and the music stays below the sound of pages turning.</p>
          <h3>Hours</h3>
          <ul className="hours">
            <li><span>Monday to Friday</span><span>8:00 – 22:00</span></li>
            <li><span>Saturday</span><span>9:00 – 22:00</span></li>
            <li><span>Sunday</span><span>10:00 – 20:00</span></li>
          </ul>
          <p className="muted">Grab the member card on the right and give it a spin. Drag it, or click to flip it over.</p>
        </Reveal>
        <div className="lanyard-box">
          <Suspense fallback={<p className="muted" style={{ padding: 24 }}>Loading…</p>}>
            <Lanyard
              frontImage={front}
              backImage={back}
              strapImage={band}
              imageFit="cover"
              cardColor="#ffffff"
              orientation="portrait"
              finish="glossy"
              cornerRadius={0.3}
              size={0.6}
              anchor="center"
              strapLength={0.5}
              strapColor="#111111"
              strapWidth={0.65}
              metal="silver"
              gravity={1}
              damping={0.5}
              elasticity={0.5}
              breeze={0.5}
              interactive
              intro
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
