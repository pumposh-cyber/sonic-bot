import { render, screen } from '@testing-library/react'
import { ChatApp } from '../ChatApp'

// jsdom doesn't implement scrollIntoView
window.HTMLElement.prototype.scrollIntoView = jest.fn()

jest.mock('@ai-sdk/react', () => ({
  useChat: jest.fn(() => ({
    messages: [],
    status: 'ready',
    sendMessage: jest.fn(),
    stop: jest.fn(),
    setMessages: jest.fn(),
    error: undefined,
    id: 'test-chat',
    regenerate: jest.fn(),
    resumeStream: jest.fn(),
    addToolResult: jest.fn(),
    addToolOutput: jest.fn(),
    addToolApprovalResponse: jest.fn(),
    clearError: jest.fn(),
  })),
}))

jest.mock('../ChatMessage', () => ({
  ChatMessage: ({ message }: any) => (
    <div data-testid="message">
      {typeof message.content === 'string'
        ? message.content
        : JSON.stringify(message.content)}
    </div>
  ),
}))

const { useChat } = jest.requireMock('@ai-sdk/react')

describe('ChatApp', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useChat.mockReturnValue({
      messages: [],
      status: 'ready',
      sendMessage: jest.fn(),
      stop: jest.fn(),
      setMessages: jest.fn(),
      error: undefined,
      id: 'test-chat',
      regenerate: jest.fn(),
      resumeStream: jest.fn(),
      addToolResult: jest.fn(),
      addToolOutput: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      clearError: jest.fn(),
    })
  })

  it('renders a chat input with SonicWall placeholder', () => {
    render(<ChatApp />)
    const input = screen.getByPlaceholderText(/SonicWall/i)
    expect(input).toBeInTheDocument()
  })

  it('renders a Send button', () => {
    render(<ChatApp />)
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument()
  })

  it('renders messages from useChat via ChatMessage', () => {
    useChat.mockReturnValue({
      messages: [
        { id: 'msg-1', role: 'user', content: 'Hello', parts: [] },
        { id: 'msg-2', role: 'assistant', content: 'Hi there!', parts: [] },
      ],
      status: 'ready',
      sendMessage: jest.fn(),
      stop: jest.fn(),
      setMessages: jest.fn(),
      error: undefined,
      id: 'test-chat',
      regenerate: jest.fn(),
      resumeStream: jest.fn(),
      addToolResult: jest.fn(),
      addToolOutput: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      clearError: jest.fn(),
    })
    render(<ChatApp />)
    const messageEls = screen.getAllByTestId('message')
    expect(messageEls).toHaveLength(2)
  })

  it('shows a loading indicator when status is streaming', () => {
    useChat.mockReturnValue({
      messages: [],
      status: 'streaming',
      sendMessage: jest.fn(),
      stop: jest.fn(),
      setMessages: jest.fn(),
      error: undefined,
      id: 'test-chat',
      regenerate: jest.fn(),
      resumeStream: jest.fn(),
      addToolResult: jest.fn(),
      addToolOutput: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      clearError: jest.fn(),
    })
    render(<ChatApp />)
    expect(screen.getByText(/thinking/i)).toBeInTheDocument()
  })

  it('shows a loading indicator when status is submitted', () => {
    useChat.mockReturnValue({
      messages: [],
      status: 'submitted',
      sendMessage: jest.fn(),
      stop: jest.fn(),
      setMessages: jest.fn(),
      error: undefined,
      id: 'test-chat',
      regenerate: jest.fn(),
      resumeStream: jest.fn(),
      addToolResult: jest.fn(),
      addToolOutput: jest.fn(),
      addToolApprovalResponse: jest.fn(),
      clearError: jest.fn(),
    })
    render(<ChatApp />)
    expect(screen.getByText(/thinking/i)).toBeInTheDocument()
  })

  it('does not show loading indicator when status is ready', () => {
    render(<ChatApp />)
    expect(screen.queryByText(/thinking/i)).not.toBeInTheDocument()
  })
})
