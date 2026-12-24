export function VerticalLines({ lines, className = '' }: { lines: string[]; className?: string }) {
  return (
    <p className={`lines ${className}`}>
      {lines.map((line) => (
        <span key={line} className="lines__column">
          {line}
        </span>
      ))}
    </p>
  )
}
