import { render, screen, fireEvent } from '@testing-library/react'
import { ChatWidget } from '../ChatWidget'

jest.mock('@ai-sdk/react', () => ({
  useChat: jest.fn(() => ({
    messages: [],
    input: '',
    status: 'ready',
    sendMessage: jest.fn(),
  })),
}))

jest.mock('../ChatMessage', () => ({
  ChatMessage: ({ message }: any) => <div data-testid="message">{typeof message.content === 'string' ? message.content : ''}</div>,
}))

beforeAll(() => {
  window.HTMLElement.prototype.scrollIntoView = jest.fn()
})

describe('ChatWidget', () => {
  it('renders collapsed by default (FAB visible, panel hidden)', () => {
    render(<ChatWidget />)
    expect(screen.getByRole('button', { name: /open support chat/i })).toBeInTheDocument()
    expect(screen.queryByPlaceholderText(/ask/i)).not.toBeInTheDocument()
  })

  it('expands when FAB is clicked', () => {
    render(<ChatWidget />)
    fireEvent.click(screen.getByRole('button', { name: /open support chat/i }))
    expect(screen.getByPlaceholderText(/ask/i)).toBeInTheDocument()
  })

  it('collapses when close button is clicked', () => {
    render(<ChatWidget />)
    fireEvent.click(screen.getByRole('button', { name: /open support chat/i }))
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(screen.queryByPlaceholderText(/ask/i)).not.toBeInTheDocument()
  })
})
