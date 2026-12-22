"use client";

export default function SatoshiOrb({ size = 88 }: { size?: number }) {
  return (
    <div className="sat-orb" style={{ width: size, height: size }} aria-hidden="true">
      <span className="sat-orb__ring" />
      <span className="sat-orb__ring sat-orb__ring--late" />
      <strong>₿</strong>
    </div>
  );
}
