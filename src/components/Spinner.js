export default function Spinner({ label = "Loading", size = 20 }) {
  return (
    <span role="status" className="inline-flex items-center">
      <span
        aria-hidden="true"
        className="animate-spin rounded-full border-2 border-stone-300 border-t-orange-700"
        style={{ width: size, height: size }}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}