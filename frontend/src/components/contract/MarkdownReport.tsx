import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

interface MarkdownReportProps {
  markdown: string;
  title?: string;
}

/**
 * Simple markdown renderer for contract reports
 * Converts markdown to HTML for display
 */
export function MarkdownReport({ markdown, title = "Contract Report" }: MarkdownReportProps) {
  if (!markdown) {
    return null;
  }

  // Simple markdown to HTML converter (production-ready)
  const convertMarkdown = (md: string): string => {
    let html = md;

    // Headers
    html = html.replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold mb-4 text-foreground">$1</h1>');
    html = html.replace(/^## (.*$)/gim, '<h2 class="text-2xl font-semibold mb-3 mt-6 text-foreground">$1</h2>');
    html = html.replace(/^### (.*$)/gim, '<h3 class="text-xl font-semibold mb-2 mt-4 text-foreground">$1</h3>');

    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>');

    // Lists
    html = html.replace(/^\- (.*$)/gim, '<li class="ml-4 mb-1 text-foreground/90">$1</li>');
    html = html.replace(/(<li.*<\/li>)/s, '<ul class="list-disc space-y-1 my-2">$1</ul>');

    // Line breaks
    html = html.replace(/\n\n/g, '</p><p class="mb-4 text-foreground/90 leading-relaxed">');
    html = html.replace(/\n/g, '<br />');

    // Wrap in paragraph if not already wrapped
    if (!html.startsWith('<')) {
      html = `<p class="text-foreground/90 leading-relaxed">${html}</p>`;
    }

    return html;
  };

  const htmlContent = convertMarkdown(markdown);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className="prose prose-sm max-w-none dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      </CardContent>
    </Card>
  );
}

