/** Rules for a user-supplied background video. Pure, so the limits are tested and shared. */
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024
export const VIDEO_TYPES = ['video/mp4', 'video/webm'] as const

export type VideoFileProblem = 'type' | 'size' | 'empty'

export const checkVideoFile = (file: { type: string; size: number }): VideoFileProblem | null => {
  if (!(VIDEO_TYPES as readonly string[]).includes(file.type)) return 'type'
  if (file.size <= 0) return 'empty'
  if (file.size > MAX_VIDEO_BYTES) return 'size'
  return null
}

export const VIDEO_PROBLEM_TEXT: Record<VideoFileProblem, string> = {
  type: 'Choose an MP4 or WebM video.',
  empty: 'That file is empty.',
  size: 'That video is over 60 MB. Choose a shorter or smaller one.',
}
