import { Link } from "react-router-dom";

/** Visible author and last-update line; mirrors the author and dateModified in the page schema. */
const PageByline = ({ dateModified, className = "" }: { dateModified: string; className?: string }) => (
  <p className={`text-xs text-muted-foreground ${className}`}>
    Автор:{" "}
    <Link to="/about" rel="author" className="underline hover:text-primary">
      Дмитрий Яцко, клинический психолог
    </Link>{" "}
    · обновлено{" "}
    <time dateTime={dateModified}>
      {new Date(dateModified).toLocaleDateString("ru", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
    </time>
  </p>
);

export default PageByline;
