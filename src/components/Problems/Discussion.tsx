import {Stack, TextField, Typography} from '@mui/material'
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import {ChangeEvent, FC, useState} from 'react'

import {apiOptions} from '@/api/api'
import {Comment, CommentState} from '@/types/api/competition'
import {AuthContainer} from '@/utils/AuthContainer'
import {formatDateTime} from '@/utils/formatDate'
import {useHasPermissions} from '@/utils/useHasPermissions'
import {useProfile} from '@/utils/useProfile'

import {Button} from '../Clickable/Button'
import {Dialog} from '../Dialog/Dialog'
import {formItemStyle} from '../FormItems/styles'
import {Loading} from '../Loading/Loading'

const CommentTextField: FC<{
  value: string
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void
}> = ({value, onChange}) => (
  <TextField multiline minRows={2} fullWidth focused={false} value={value} onChange={onChange} sx={formItemStyle} />
)

interface DiscussionProps {
  problemId?: number
  invalidateSeriesQuery: () => Promise<void>
}

export const Discussion: FC<DiscussionProps> = ({problemId, invalidateSeriesQuery}) => {
  const [commentText, setCommentText] = useState('')
  const [hiddenResponseText, setHiddenResponseText] = useState('')
  const [hiddenResponseDialogId, sethiddenResponseDialogId] = useState<number>()
  const [deleteDialogId, setDeleteDialogId] = useState<number | undefined>()
  const [publishDialogId, setPublishDialogId] = useState<number | undefined>()

  const commentsQuery = apiOptions.competition.problem.comments(problemId)
  const {data: comments, isLoading: commentsIsLoading} = useQuery(commentsQuery)

  const {hasPermissions} = useHasPermissions()

  const {isAuthed} = AuthContainer.useContainer()

  const {profile} = useProfile()
  const userId = profile?.user_id

  const queryClient = useQueryClient()

  const invalidateCommentsAndCount = async () => {
    await Promise.all([
      queryClient.invalidateQueries({queryKey: commentsQuery.queryKey}),
      // comment count comes from problem from series
      invalidateSeriesQuery(),
    ])
  }

  const {mutate: addComment, isPending} = useMutation({
    ...apiOptions.competition.problem.addComment(),
    onSuccess: () => {
      setCommentText('')
      invalidateCommentsAndCount()
    },
  })

  const {mutate: publishComment} = useMutation({
    ...apiOptions.competition.comment.publish(),
    onSuccess: () => {
      invalidateCommentsAndCount()
    },
  })

  const openHiddenResponse = (comment: Comment) => {
    sethiddenResponseDialogId(comment.id)
    setHiddenResponseText(comment.hidden_response ?? '')
  }
  const closeHiddenResponse = () => {
    sethiddenResponseDialogId(undefined)
    setHiddenResponseText('')
  }

  const {mutate: hideComment, isPending: isHideCommentPending} = useMutation({
    ...apiOptions.competition.comment.hide(),
    onSuccess: () => {
      invalidateCommentsAndCount()
      closeHiddenResponse()
    },
  })

  const {mutate: confirmDeleteComment} = useMutation({
    ...apiOptions.competition.comment.delete(),
    onSuccess: () => {
      invalidateCommentsAndCount()
    },
  })

  const handleCommentChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setCommentText(e.currentTarget.value)
  }
  const handleHiddenResponseChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setHiddenResponseText(e.currentTarget.value)
  }

  const close = () => setDeleteDialogId(undefined)
  const agree = () => {
    if (deleteDialogId !== undefined) confirmDeleteComment(deleteDialogId)
    close()
  }

  const closePublishDialog = () => setPublishDialogId(undefined)
  const agreePublish = () => {
    if (publishDialogId !== undefined) publishComment(publishDialogId)
    closePublishDialog()
  }

  return (
    <>
      {/* delete comment dialog */}
      <Dialog
        open={deleteDialogId !== undefined}
        close={close}
        title="Vymazať komentár?"
        contentText="Komentár bude nenávratne vymazaný."
        actions={
          <>
            <Button variant="button2" onClick={agree}>
              Potvrdiť
            </Button>
            <Button variant="button2" onClick={close}>
              Zavrieť
            </Button>
          </>
        }
      />
      {/* publish comment with hidden response confirmation dialog */}
      <Dialog
        open={publishDialogId !== undefined}
        close={closePublishDialog}
        title="Zverejniť komentár?"
        contentText="Komentár obsahuje odpoveď vedúceho, ktorá bude po zverejnení stratená."
        actions={
          <>
            <Button variant="button2" onClick={agreePublish}>
              Potvrdiť
            </Button>
            <Button variant="button2" onClick={closePublishDialog}>
              Zavrieť
            </Button>
          </>
        }
      />
      <Stack gap={1} sx={{overflow: 'hidden'}}>
        <Stack gap={1} sx={{overflowY: 'auto', overscrollBehaviorY: 'contain'}}>
          {commentsIsLoading && <Loading />}
          {comments &&
            comments.map((comment) => {
              const isPostedByMe = userId === comment.posted_by

              return (
                <Stack sx={comment.state !== CommentState.Published ? {color: 'gray'} : {}} key={comment.id}>
                  <Stack gap={1} direction="row" justifyContent={'space-between'}>
                    <Typography variant="h3" component="span" sx={{wordBreak: 'break-word'}}>
                      {comment.posted_by_name}
                      {comment.from_staff ? ' (Vedúci)' : ''}
                    </Typography>
                    <Typography variant="body2" fontWeight={275} textTransform="uppercase">
                      {formatDateTime(comment.posted_at)}
                    </Typography>
                  </Stack>
                  <Typography variant="body1" sx={{wordBreak: 'break-word'}}>
                    {comment.text}
                  </Typography>
                  {comment.hidden_response && (
                    <Stack ml={2}>
                      <Typography variant="h3" component="span">
                        Vedúci:
                      </Typography>
                      <Typography variant="body1" sx={{wordBreak: 'break-word'}}>
                        {comment.hidden_response}
                      </Typography>
                    </Stack>
                  )}
                  {comment.state === CommentState.WaitingForReview && (
                    <Typography variant="body3">* komentár čaká na schválenie</Typography>
                  )}
                  {comment.state === CommentState.Hidden && (
                    <Typography variant="body3">* tento komentár nie je verejný</Typography>
                  )}
                  {hiddenResponseDialogId === comment.id ? (
                    <Stack mt={1} mb={4} gap={1}>
                      <CommentTextField value={hiddenResponseText} onChange={handleHiddenResponseChange} />
                      <Stack gap={1} alignSelf="end" direction="row">
                        <Button
                          onClick={() =>
                            hideComment({
                              commentId: comment.id,
                              hiddenResponse: hiddenResponseText,
                            })
                          }
                          variant="button3"
                          disabled={
                            !hiddenResponseText ||
                            hiddenResponseText === comment.hidden_response ||
                            isHideCommentPending
                          }
                        >
                          {comment.state === CommentState.Hidden ? 'Uložiť odpoveď' : 'Odpovedať na príspevok'}
                        </Button>
                        <Button onClick={closeHiddenResponse} variant="button3">
                          Zrušiť
                        </Button>
                      </Stack>
                    </Stack>
                  ) : (
                    <Stack gap={1} alignSelf="end" direction="row">
                      {comment.state !== CommentState.Published && hasPermissions && (
                        <Button
                          onClick={() =>
                            comment.hidden_response ? setPublishDialogId(comment.id) : publishComment(comment.id)
                          }
                          variant="button3"
                        >
                          Zverejniť
                        </Button>
                      )}
                      {hasPermissions && (
                        <Button onClick={() => openHiddenResponse(comment)} variant="button3">
                          {comment.state === CommentState.Hidden ? 'Upraviť odpoveď' : 'Skryť'}
                        </Button>
                      )}
                      {/* veduci moze zmazat svoj komentar v hocijakom stave, ucastnik moze zmazat svoj nepublishnuty komentar */}
                      {isPostedByMe && (hasPermissions || comment.state !== CommentState.Published) && (
                        <Button onClick={() => setDeleteDialogId(comment.id)} variant="button3">
                          Vymazať
                        </Button>
                      )}
                    </Stack>
                  )}
                </Stack>
              )
            })}
        </Stack>

        <Stack gap={1}>
          {isAuthed ? (
            <>
              <CommentTextField value={commentText} onChange={handleCommentChange} />
              <Stack alignSelf="end">
                <Button
                  variant="button2"
                  onClick={() => problemId !== undefined && addComment({problemId, text: commentText})}
                  disabled={isPending || !commentText || problemId === undefined}
                >
                  Odoslať
                </Button>
              </Stack>
            </>
          ) : (
            <Typography variant="body2" sx={{color: 'gray'}}>
              Prispievať do diskusie môžu len prihlásení uživatelia.
            </Typography>
          )}
        </Stack>
      </Stack>
    </>
  )
}
