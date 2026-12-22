import "./GuideLinks.css";

export default function GuideLinks({ chapters }) {
  if (chapters.length === 0) return null;
  return (
    <p className="guide-links">
      ガイド:{" "}
      {chapters.map((c) => (
        <a key={c.slug} href={`guide/${c.slug}/`}>
          {c.title}
        </a>
      ))}
    </p>
  );
}
