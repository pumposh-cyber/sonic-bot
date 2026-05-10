import { render, screen } from '@testing-library/react'
import { ChatMessage } from '../ChatMessage'
import type { UIMessage } from 'ai'

jest.mock('react-markdown', () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => <>{children}</> }))
jest.mock('remark-gfm', () => ({ __esModule: true, default: () => {} }))

jest.mock('../EscalationForm', () => ({
  EscalationForm: ({ summary }: { summary: string }) => <div data-testid="escalation-form">{summary}</div>,
}))

const baseProps = {
  transcript: 'User: help\nBot: escalating',
  onSubmitted: jest.fn(),
}

function makeUserMessage(text: string): UIMessage {
  return {
    id: 'msg-user-1',
    role: 'user',
    parts: [{ type: 'text', text }],
  }
}

function makeAssistantMessage(text: string): UIMessage {
  return {
    id: 'msg-asst-1',
    role: 'assistant',
    parts: [{ type: 'text', text }],
  }
}

function makeEscalationMessage(summary: string): UIMessage {
  return {
    id: 'msg-asst-2',
    role: 'assistant',
    parts: [
      {
        type: 'dynamic-tool',
        toolName: 'escalate_to_support',
        toolCallId: 'call-123',
        state: 'output-available',
        input: { summary },
        output: { action: 'escalate', summary },
      } as any,
    ],
  }
}

describe('ChatMessage', () => {
  beforeEach(() => jest.clearAllMocks())

  it('renders user messages with justify-end class', () => {
    const message = makeUserMessage('Hello, I need help.')
    const { container } = render(<ChatMessage message={message} {...baseProps} />)
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper?.className).toContain('justify-end')
  })

  it('renders assistant messages with their text content', () => {
    const message = makeAssistantMessage('Here is the answer to your question.')
    render(<ChatMessage message={message} {...baseProps} />)
    expect(screen.getByText('Here is the answer to your question.')).toBeInTheDocument()
  })

  it('renders EscalationForm when message contains escalate_to_support tool result', () => {
    const summary = 'User cannot connect after firmware update'
    const message = makeEscalationMessage(summary)
    render(<ChatMessage message={message} {...baseProps} />)
    expect(screen.getByTestId('escalation-form')).toBeInTheDocument()
    expect(screen.getByText(summary)).toBeInTheDocument()
  })

  it('returns null when message has no text content and no escalation', () => {
    const message: UIMessage = {
      id: 'msg-empty',
      role: 'assistant',
      parts: [],
    }
    const { container } = render(<ChatMessage message={message} {...baseProps} />)
    expect(container.firstChild).toBeNull()
  })
})
