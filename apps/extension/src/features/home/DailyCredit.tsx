import { useDailyPhoto } from '@/state/dailyPhoto'

const link = 'underline decoration-canvas-line underline-offset-2 hover:text-canvas-muted'

/** On-screen credit for the daily photo: title (links to its Commons page), author, licence. Required by CC BY and CC BY-SA. */
export function DailyCredit() {
  const { credit } = useDailyPhoto(true)
  if (!credit) return <>Daily photo</>
  return (
    <>
      <a href={credit.pageUrl} target="_blank" rel="noreferrer noopener" className={link}>
        {credit.title}
      </a>
      {' by '}
      {credit.authorUrl ? (
        <a href={credit.authorUrl} target="_blank" rel="noreferrer noopener" className={link}>
          {credit.author}
        </a>
      ) : (
        credit.author
      )}
      {', '}
      {credit.licenceUrl ? (
        <a href={credit.licenceUrl} target="_blank" rel="noreferrer noopener" className={link}>
          {credit.licence}
        </a>
      ) : (
        credit.licence
      )}
      {', via Wikimedia Commons'}
    </>
  )
}
