import {FormEvent, useCallback, useRef} from 'react'
import {NumberInput} from 'react-admin'

import {isValidSolutionScore, maxSolutionScore, minSolutionScore, solutionScoreError} from '@/utils/solutionScore'

export const SolutionScoreInput = () => {
  // For text the browser can't parse (e.g. a lone "-"), the input reports an empty value and NumberInput stores null.
  // React's onChange skips such keystrokes when the reported value stays "", so this listens to every native input.
  const hasBadInput = useRef(false)

  const validateScore = useCallback((value: number | null | undefined) => {
    if (hasBadInput.current || (value != null && !isValidSolutionScore(value))) {
      return solutionScoreError
    }
  }, [])

  return (
    <NumberInput
      source="score"
      min={minSolutionScore}
      max={maxSolutionScore}
      step={1}
      validate={validateScore}
      slotProps={{
        htmlInput: {
          onInput: (event: FormEvent<HTMLInputElement>) => {
            hasBadInput.current = event.currentTarget.validity.badInput
          },
        },
      }}
    />
  )
}
