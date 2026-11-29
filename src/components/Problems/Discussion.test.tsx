import {screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {beforeEach, describe, expect, it, vi} from 'vitest'

import {apiAxios} from '@/api/apiAxios'
import {Comment, CommentState} from '@/types/api/competition'
import {renderWithProviders} from '@/utils/testUtils'

import {Discussion} from './Discussion'

vi.mock('@/utils/AuthContainer', () => ({
  AuthContainer: {useContainer: () => ({isAuthed: true})},
}))

vi.mock('@/utils/useProfile', () => ({
  useProfile: () => ({profile: {user_id: 99}, isLoading: false}),
}))

const makeComment = (overrides: Partial<Comment> = {}): Comment => ({
  id: 1,
  posted_by_name: 'Participant',
  edit_allowed: false,
  text: 'Question about the problem',
  posted_at: '2026-01-01T10:00:00Z',
  state: CommentState.WaitingForReview,
  hidden_response: null,
  problem: 7,
  posted_by: 1,
  from_staff: false,
  ...overrides,
})

const renderDiscussion = (comments: Comment[]) => {
  vi.mocked(apiAxios.get).mockResolvedValue({data: comments})
  vi.mocked(apiAxios.post).mockResolvedValue({data: ''})
  return renderWithProviders(<Discussion problemId={7} invalidateSeriesQuery={async () => {}} />)
}

// the response input renders inside the comment list, above the new comment input
const getResponseInput = () => screen.getAllByRole('textbox')[0]

// typing into MUI multiline TextFields takes seconds on a busy machine, more than the default 5 s timeout
describe('Discussion', {timeout: 15_000}, () => {
  beforeEach(() => {
    vi.mocked(apiAxios.get).mockReset()
    vi.mocked(apiAxios.post).mockReset()
  })

  it('closes the hide response input on cancel without sending anything', async () => {
    renderDiscussion([makeComment()])

    await userEvent.click(await screen.findByRole('button', {name: 'Skryť'}))
    await userEvent.type(getResponseInput(), 'Draft')
    await userEvent.click(screen.getByRole('button', {name: 'Zrušiť'}))

    expect(screen.queryByRole('button', {name: 'Odpovedať na príspevok'})).not.toBeInTheDocument()
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    expect(apiAxios.post).not.toHaveBeenCalled()

    // reopening starts empty
    await userEvent.click(screen.getByRole('button', {name: 'Skryť'}))
    expect(getResponseInput()).toHaveValue('')
  })

  it('edits the hidden response of a hidden comment', async () => {
    renderDiscussion([makeComment({state: CommentState.Hidden, hidden_response: 'Old answer'})])

    expect(await screen.findByText('Old answer')).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Skryť'})).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', {name: 'Upraviť odpoveď'}))
    const input = getResponseInput()
    expect(input).toHaveValue('Old answer')

    const save = screen.getByRole('button', {name: 'Uložiť odpoveď'})
    expect(save).toBeDisabled()

    await userEvent.clear(input)
    await userEvent.type(input, 'New answer')
    await userEvent.click(save)

    expect(apiAxios.post).toHaveBeenCalledWith('/competition/comment/1/hide', {hidden_response: 'New answer'})
  })
})
