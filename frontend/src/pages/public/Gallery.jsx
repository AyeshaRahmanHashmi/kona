import PageHead from '@/components/ui/PageHead';
import ChromaGrid from '@/components/effects/ChromaGrid';
import { useTheme } from '@/context/ThemeContext';
import g1 from '@/assets/images/gallery-1.jpg';
import g2 from '@/assets/images/gallery-2.jpg';
import g3 from '@/assets/images/gallery-3.jpg';
import g4 from '@/assets/images/gallery-4.jpg';
import g5 from '@/assets/images/gallery-5.jpg';
import g6 from '@/assets/images/gallery-6.jpg';

// Replace these images (src/assets/images) with real photos of Kona. Titles and accent colours are up to you.
const ITEMS = [
  { image: g1, title: 'Side View', subtitle: 'Morning light', accent: '#f0b429' },
  { image: g2, title: 'Quiet bench', subtitle: 'Low voices only', accent: '#5cc8b8' },
  { image: g3, title: 'Group tables', subtitle: 'Round tables for four', accent: '#ff8a4c' },
  { image: g4, title: 'The coffee corner', subtitle: 'Slow brews', accent: '#c98b5a' },
  { image: g5, title: 'Book Wall', subtitle: 'Evening study', accent: '#ffd23f' },
  { image: g6, title: 'Coffee Table', subtitle: 'Sip slowly', accent: '#a98bff' },
];

export default function Gallery() {
  const { theme } = useTheme();
  return (
    <div className="container page">
      <PageHead title="Gallery" lead="Move your cursor over the photos to bring them to life." />
      <div className="gallery-wrap">
        <ChromaGrid
          items={ITEMS}
          columns={3}
          radius={260}
          reveal="spotlight"
          minCardWidth={180}
          gap={12}
          aspectRatio="3 / 2"
          cardRadius={22}
          showInfo
          frame={false}
          softness={0.6}
          damping={0.45}
          fadeOut={0.6}
          grayscale={1}
          dim={0.12}
          glow={0.5}
          borderGlow={1}
          theme={theme}
        />
      </div>
    </div>
  );
}
