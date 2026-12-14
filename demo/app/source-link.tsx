const repository = "https://github.com/SafetyMP/HR-ERP";

export function SourceLink({
  path,
  children = "SafetyMP/HR-ERP",
}: {
  path?: string;
  children?: string;
}) {
  return (
    <a
      className="hr-source"
      href={path ? repository + "/blob/main/" + path : repository}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <span className="sr-only"> (opens GitHub in a new tab)</span>
    </a>
  );
}
