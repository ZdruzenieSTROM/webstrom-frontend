import {act, fireEvent, render, screen, within} from '@testing-library/react'
import {useState} from 'react'
import {AdminContext} from 'react-admin'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'

import {myI18nProvider} from '@/components/Admin/i18nProvider'
import {renderPdfAsPng} from '@/utils/renderPdfAsPng'

import {emptyDraft, planSeriesImport, problemData, RowToSave} from './planSeriesImport'
import {ProblemsImportDialog} from './ProblemsImportDialog'

vi.mock('@/utils/renderPdfAsPng', () => ({renderPdfAsPng: vi.fn()}))

const latex = String.raw`\newcommand{\zadIIsI}{Test zadania.}`
const pdf = new File(['pdf'], 'diagram.pdf', {type: 'application/pdf'})
const png = new File(['png'], 'diagram.png', {type: 'image/png'})

const TestDialog = ({onConfirm}: {onConfirm: (rows: RowToSave[]) => void}) => {
  const [draft, setDraft] = useState({...emptyDraft, latex})
  return (
    <AdminContext i18nProvider={myI18nProvider}>
      <ProblemsImportDialog
        open
        onClose={vi.fn()}
        seriesOrder={1}
        plan={planSeriesImport(draft.latex, 1, [])}
        draft={draft}
        onDraftChange={setDraft}
        confirmLabel="Uložiť"
        onConfirm={onConfirm}
      />
    </AdminContext>
  )
}

const selectFile = (file: File) => {
  const input = screen.getByRole('dialog').querySelector('input[type="file"]')!
  fireEvent.change(input, {target: {files: [file]}})
}

beforeEach(() => {
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = (file: File) => 'blob:' + file.name
      static revokeObjectURL = vi.fn()
    },
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.mocked(renderPdfAsPng).mockReset()
})

describe(ProblemsImportDialog, () => {
  it('waits for the PDF conversion and confirms with a PNG attachment', async () => {
    const conversion = Promise.withResolvers<File>()
    vi.mocked(renderPdfAsPng).mockReturnValueOnce(conversion.promise)
    const confirm = vi.fn<(rows: RowToSave[]) => void>()
    render(<TestDialog onConfirm={confirm} />)

    selectFile(pdf)
    expect(screen.getByRole('button', {name: 'Uložiť'})).toBeDisabled()
    expect(await screen.findByText('Prebieha prevod PDF na obrázok…')).toBeVisible()

    await act(() => {
      conversion.resolve(png)
      return conversion.promise
    })

    expect(await screen.findByRole('img')).toHaveAttribute('src', 'blob:diagram.png')
    fireEvent.click(screen.getByRole('button', {name: 'Uložiť'}))
    const [row] = confirm.mock.calls[0][0]
    const data = problemData(row, {series: 1, order: row.order})
    expect(data.formData instanceof FormData ? data.formData.get('image') : undefined).toBe(png)
    // the admin context and dialog make this test take seconds, a loaded machine hit the default 5 s
  }, 15_000)

  it.each([
    {
      kind: 'a broken PDF',
      convert: () => Promise.reject(new Error('broken PDF')),
      message: 'PDF sa nepodarilo previesť na obrázok. Skús nahrať iné PDF, JPG alebo PNG.',
    },
    {
      kind: 'a multi-page PDF',
      convert: () => Promise.resolve(null),
      message: 'Nahraj PDF s jednou stranou.',
    },
  ])('shows an inline error for $kind and keeps the attached image', async ({convert, message}) => {
    vi.mocked(renderPdfAsPng).mockImplementationOnce(convert)
    const confirm = vi.fn<(rows: RowToSave[]) => void>()
    render(<TestDialog onConfirm={confirm} />)

    selectFile(png)
    selectFile(pdf)

    const alert = await within(screen.getByRole('dialog')).findByRole('alert')
    expect(alert).toHaveTextContent(message)
    expect(alert).toBeVisible()
    fireEvent.click(screen.getByRole('button', {name: 'Uložiť'}))
    expect(confirm.mock.calls[0][0][0].file).toBe(png)
  })
})
