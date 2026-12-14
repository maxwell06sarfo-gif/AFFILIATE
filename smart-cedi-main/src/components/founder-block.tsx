export function FounderBlock() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div>
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">Founder</p>
        <h2 className="mt-3 font-display text-4xl text-ivory">A note from the founder</h2>
        <div className="mt-4 h-0.5 w-12 bg-gold" />
        <p className="mt-6 text-lg text-ivory">
          Smart Cedi exists because Ghanaian students are asked to manage money, grades and a full life at the same
          time — usually without a system built for that reality.
        </p>
        <p className="mt-4 text-muted">
          The guides and planners on this site are that system. They are practical, usable on a phone between classes,
          and printable when paper is easier. The video is the founder's own note.
        </p>
      </div>

      <div className="flex justify-center">
        <video
          className="w-full max-w-sm rounded-lg border border-line bg-black"
          controls
          playsInline
          preload="metadata"
          aria-label="Smart Cedi founder video"
        >
          <source src="/video/founder.mp4" type="video/mp4" />
        </video>
      </div>
    </div>
  );
}
