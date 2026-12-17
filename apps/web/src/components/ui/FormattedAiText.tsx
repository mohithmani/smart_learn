import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Renders Gemini AI Markdown responses (headings, bold highlights, bullet points,
 * numbered lists, GFM tables, and code blocks) using react-markdown + remark-gfm.
 */
export function FormattedAiText({ text }: { text: string }) {
  return (
    <div className="space-y-2.5 text-sm text-[#2A2623]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h3 className="pt-1 text-base font-bold text-[#1E2422]">{children}</h3>
          ),
          h2: ({ children }) => (
            <h4 className="pt-1 text-sm font-bold text-[#1E2422]">{children}</h4>
          ),
          h3: ({ children }) => (
            <h5 className="pt-0.5 text-sm font-semibold text-[#3B261D]">{children}</h5>
          ),
          h4: ({ children }) => (
            <h6 className="text-xs font-bold uppercase tracking-wide text-[#3B261D]">{children}</h6>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-bold text-[#1E2422]">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 pl-5 leading-relaxed">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#C26945] pl-3 text-[#5E6562] italic">
              {children}
            </blockquote>
          ),
          pre: ({ children }) => (
            <pre className="overflow-x-auto rounded-xl border border-[#DFD2C3] bg-[#231F1D] p-3.5 font-mono text-xs text-[#F8F4EC]">
              {children}
            </pre>
          ),
          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(className && className.includes('language-'));
            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="rounded bg-[#F3EDE2] px-1.5 py-0.5 font-mono text-[12px] text-[#3B261D]"
                {...props}
              >
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto rounded-xl border border-[#E5D9CA]">
              <table className="w-full border-collapse text-left text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#FBF6EE] font-semibold text-[#3B261D]">{children}</thead>
          ),
          th: ({ children }) => <th className="border-b border-[#E5D9CA] px-3 py-2">{children}</th>,
          td: ({ children }) => (
            <td className="border-b border-[#EAE8E2] px-3 py-2 align-top">{children}</td>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#9A4B2C] underline"
            >
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
