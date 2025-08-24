import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import App from '../App'

describe('App', () => {
  it('renders without crashing', () => {
    render(<App />)
    expect(screen.getByText('My Code Assistant')).toBeInTheDocument()
  })

  it('renders all feature tabs', () => {
    render(<App />)
    
    expect(screen.getByText('Code Generation')).toBeInTheDocument()
    expect(screen.getByText('Code Explanation')).toBeInTheDocument()
    expect(screen.getByText('Code Refactoring')).toBeInTheDocument()
    expect(screen.getByText('Debugging Assistance')).toBeInTheDocument()
  })

  it('switches between features when tabs are clicked', () => {
    render(<App />)
    
    // Initially should show Code Generation (default)
    // Click on Code Generation tab
    fireEvent.click(screen.getByText('Code Generation'))
    expect(screen.getByText('Describe what you want to build')).toBeInTheDocument()
    
    // Click on Code Explanation tab
    fireEvent.click(screen.getByText('Code Explanation'))
    expect(screen.getByText('Code Explanation')).toBeInTheDocument()
  })

  it('has proper accessibility attributes', () => {
    render(<App />)
    
    // Check for main landmark
    expect(screen.getByRole('main')).toBeInTheDocument()
    
    // Check for tabs
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(4)
    
    // Check that one tab is selected
    const selectedTabs = tabs.filter(tab => tab.getAttribute('aria-selected') === 'true')
    expect(selectedTabs).toHaveLength(1)
  })
})