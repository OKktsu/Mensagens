export function Wave() {
  return (
    <span className="brand-wave" aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <Wave />
      PulseChat
    </span>
  );
}
