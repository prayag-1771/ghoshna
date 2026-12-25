// The announcements that were checked and recorded beforehand. They work without the voice service.
import saved from './lines.json' with { type: 'json' }

export interface ReadyLine {
  text: string
  /** Address of the recording on this site. */
  file: string
  seconds: number
  /** What understand() said the crowd would do after this line, in the same form as Understood.groups. */
  groups: Record<string, Record<string, number>>
  hurry: number
}
export interface ReadyInstruction {
  /** The meaning in plain English. */
  means: string
  /** Which group is meant to do what. */
  want: Record<string, string>
  in: Partial<Record<string, ReadyLine>>
}

/** Language code -> its name in its own letters. */
export const LANGUAGES: Record<string, string> = saved.languages
/** Instruction id, for example "lane.back" -> the line in each language. */
export const LINES = saved.lines as Record<string, ReadyInstruction>

const plain = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim()
let byText: Map<string, ReadyLine> | null = null

/** The ready line with exactly this text, if there is one. */
export function readyLine(text: string): ReadyLine | null {
  byText ??= new Map(Object.values(LINES).flatMap((l) => Object.values(l.in).map((r) => [plain(r!.text), r!] as const)))
  return byText.get(plain(text)) ?? null
}
