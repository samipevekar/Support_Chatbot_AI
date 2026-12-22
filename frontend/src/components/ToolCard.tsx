export type ToolPart = {
  type: string;
  toolCallId: string;
  state: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
};

// a part is a tool part when its type starts with "tool-"
export function isToolPart(part: { type: string }): part is ToolPart {
  return part.type.startsWith('tool-');
}

type Summary = { text: string; tone: 'running' | 'ok' | 'warn' | 'error' };

function summarize(toolName: string, part: ToolPart): Summary {
  const input = (part.input ?? {}) as Record<string, any>;
  const output = (part.output ?? {}) as Record<string, any>;

  // 1) still working
  if (part.state === 'input-streaming' || part.state === 'input-available') {
    if (toolName === 'getOrderStatus') {
      return { text: `Checking order ${input.orderId ?? '…'}…`, tone: 'running' };
    }
    if (toolName === 'searchFaq') {
      return { text: `Searching help center${input.query ? ` for "${input.query}"` : ''}…`, tone: 'running' };
    }
    return { text: `Running ${toolName}…`, tone: 'running' };
  }

  // 2) the tool threw
  if (part.state === 'output-error') {
    return { text: `${toolName} failed`, tone: 'error' };
  }

  // 3) finished: but our tools return { error } instead of throwing
  if (output.error) {
    return { text: String(output.error), tone: 'warn' };
  }

  if (toolName === 'getOrderStatus') {
    return { text: `Order ${output.orderId}: ${output.status} (arrives ${output.eta})`, tone: 'ok' };
  }
  if (toolName === 'searchFaq') {
    if (output.found === false) return { text: 'No matching help articles', tone: 'warn' };
    const n = Array.isArray(output.entries) ? output.entries.length : 0;
    return { text: `Found ${n} help article${n === 1 ? '' : 's'}`, tone: 'ok' };
  }

  return { text: `${toolName} done`, tone: 'ok' };
}

export function ToolCard({ part }: { part: ToolPart }) {
  const toolName = part.type.slice('tool-'.length);
  const { text, tone } = summarize(toolName, part);

  return (
    <div className={`tool ${tone}`}>
      <div className="tool-row">
        <span className="tool-dot" />
        <span>{text}</span>
      </div>
      <details>
        <summary>details</summary>
        <pre>{JSON.stringify({ state: part.state, input: part.input, output: part.output }, null, 2)}</pre>
      </details>
    </div>
  );
}