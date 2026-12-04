const URL_RE = /(https?:\/\/[^\s]+)/g;

// turns bare urls in plain text into links
export const formatLinksInText = (text: string, className?: string) =>
  text.split(URL_RE).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={className}>
        {part}
      </a>
    ) : (
      part
    ),
  );
