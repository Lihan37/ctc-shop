export function BrandName({ company }: { company: string }) {
  const words = company.toUpperCase().split(' ');
  const last = words.length > 1 ? words.pop() : '';
  return (
    <span className="brand-wordmark">
      {words.join(' ')}
      {last && <span>{last}</span>}
    </span>
  );
}
