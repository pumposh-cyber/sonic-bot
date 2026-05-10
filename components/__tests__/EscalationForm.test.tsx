import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { EscalationForm } from '../EscalationForm'

global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) })

describe('EscalationForm', () => {
  const defaultProps = {
    summary: 'User cannot connect after firmware update',
    product: 'TZ Series',
    transcript: 'User: help\nBot: escalating',
    onSubmitted: jest.fn(),
  }

  beforeEach(() => jest.clearAllMocks())

  it('renders with pre-filled summary as description', () => {
    render(<EscalationForm {...defaultProps} />)
    const textarea = screen.getByDisplayValue('User cannot connect after firmware update')
    expect(textarea).toBeInTheDocument()
  })

  it('renders with pre-filled product field', () => {
    render(<EscalationForm {...defaultProps} />)
    const productInput = screen.getByDisplayValue('TZ Series')
    expect(productInput).toBeInTheDocument()
  })

  it('shows confirmation message after successful submit', async () => {
    render(<EscalationForm {...defaultProps} />)
    fireEvent.change(screen.getByPlaceholderText(/your name/i), { target: { value: 'Jane Doe' } })
    fireEvent.change(screen.getByPlaceholderText(/your email/i), { target: { value: 'jane@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /send to support/i }))

    await waitFor(() => {
      expect(screen.getByText(/ticket submitted/i)).toBeInTheDocument()
    })
  })

  it('calls onSubmitted callback after successful submit', async () => {
    render(<EscalationForm {...defaultProps} />)
    fireEvent.change(screen.getByPlaceholderText(/your name/i), { target: { value: 'Jane' } })
    fireEvent.change(screen.getByPlaceholderText(/your email/i), { target: { value: 'jane@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /send to support/i }))

    await waitFor(() => expect(defaultProps.onSubmitted).toHaveBeenCalled())
  })
})
