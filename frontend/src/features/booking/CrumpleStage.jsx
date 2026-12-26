import { lazy, Suspense, useMemo } from 'react';
import { receiptToImage } from './receiptImage';

// three.js is only downloaded when this screen opens.
const PaperCrumple = lazy(() => import('@/components/effects/PaperCrumple'));

/** Shown after the bill is printed: hold and drag the paper to crumple it. */
export default function CrumpleStage({ receipt, onBack, onDone }) {
  const img = useMemo(() => receiptToImage(receipt), [receipt]);
  const width = 300;
  const height = Math.round((width * img.height) / img.width);
  return (
    <div className="crumple-stage">
      <h3>Printed. Done with it?</h3>
      <p className="muted" style={{ marginInline: 'auto' }}>Press and hold the paper to crumple it. Let go and it springs back.</p>
      <Suspense fallback={<p className="muted">Loading paper…</p>}>
        <PaperCrumple
          src={img.url}
          alt={`Receipt ${receipt.number}`}
          width={width}
          height={height}
          sceneHeight={Math.min(520, height + 90)}
          releaseBehavior="restore"
          crumpleAmount={0.85}
          crumpleDuration={0.55}
          releaseDuration={0.4}
          foldCount={6}
          foldSharpness={0.6}
          wrinkleDepth={0.65}
          creaseStrength={0.18}
          paperColor="#f4f0e8"
          paperTexture={0.08}
          draggable
          returnToOrigin
          imageFit="contain"
          roughness={0.92}
          lightIntensity={1.8}
          lightAngle={-35}
          shadow
          shadowOpacity={0.16}
          dragRotation={10}
          dragRadius={180}
          rotation={0}
          seed={7}
          detail={64}
        />
      </Suspense>
      <div className="receipt-actions">
        <button className="btn ghost" onClick={onBack}>Show receipt again</button>
        <button className="btn" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}
