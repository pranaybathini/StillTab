/** Five-letter word guessing: six tries, each guess marked hit (right place), near (elsewhere) or miss. */
export const WORDS = (
  'about above adapt adult after again agent agree ahead alarm album alert alike alive allow alone along angle angry apart apple apply arena argue arise armor array aside asset audio avoid awake award aware ' +
  'basic beach begin being below bench birth black blame blank blind block blood board boost brain brand bread break brick brief bring broad brown build bunch cabin candy carry catch cause chain chair chalk charm chase cheap check chest chief child chill civil claim class clean clear climb clock close cloud coach coast color count court cover craft crane crowd crown curve ' +
  'daily dance delay depth dream dress drink drive early earth eight empty enjoy enter equal event every exact extra faith fancy field fight final flame flash fleet floor flour focus force frame fresh front fruit giant glass globe grace grain grand grass green group guard guess guest guide ' +
  'happy heart heavy honey horse hotel house human ideal image index inner input issue ivory jelly joint judge juice knife known label large laser later laugh layer learn least leave legal lemon level light limit linen local logic loose lucky lunch ' +
  'magic major maple march match maybe media merry metal minor model money month moral mount mouse mouth movie music never night noble noise north novel nurse ocean offer often olive onion order other outer owner ' +
  'paint panel paper party pause peace pearl phase phone photo piano piece pilot pitch place plain plane plant plate point polar power press price pride prize proof proud quick quiet quite radio raise range rapid ratio reach ready relax reply river robot rough round route royal rural ' +
  'salad scale scene scope score sense serve seven shade shape share sharp sheep sheet shelf shell shift shine shirt shore short sight skill sleep slice slide small smart smile smoke solid solve sound south space spare speak speed spend spice spoon sport staff stage stair stand start state steam steel stick still stone store storm story sugar sunny super sweet swing ' +
  'table taste teach thank theme there thing think third three tiger tight title toast today tooth topic total touch tower trace track trade train treat trend trial tribe trust truth twice under union unity upper urban usage usual valid value video visit vital voice waste watch water wheel where which while white whole world worth would write wrong young youth zebra'
).split(' ')

export type Mark = 'hit' | 'near' | 'miss'
export const LEN = 5
export const TRIES = 6

/** Marks a guess against the answer; repeated letters are only marked as often as they occur in the answer. */
export const mark = (guess: string, answer: string): Mark[] => {
  const out: Mark[] = Array(guess.length).fill('miss')
  const left: Record<string, number> = {}
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) out[i] = 'hit'
    else left[answer[i]] = (left[answer[i]] ?? 0) + 1
  }
  for (let i = 0; i < guess.length; i++) {
    if (out[i] === 'hit') continue
    if (left[guess[i]] > 0) {
      out[i] = 'near'
      left[guess[i]]--
    }
  }
  return out
}

/** Best mark seen so far for each letter, for colouring the keyboard. */
export const keyMarks = (guesses: readonly string[], answer: string): Record<string, Mark> => {
  const rank: Record<Mark, number> = { miss: 0, near: 1, hit: 2 }
  const out: Record<string, Mark> = {}
  for (const g of guesses)
    mark(g, answer).forEach((m, i) => {
      const l = g[i]
      if (!out[l] || rank[m] > rank[out[l]]) out[l] = m
    })
  return out
}

export const pick = (rand: () => number): string => WORDS[Math.floor(rand() * WORDS.length)]
