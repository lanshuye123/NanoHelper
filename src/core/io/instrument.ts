import { ANODES } from '@/core/diffraction/scattering'
import type { PatternHeaderField } from '@/core/pipeline/types'

/**
 * Instrument-exported XRD text files (Rigaku and similar software).
 *
 * The layout is a short free-form header followed by a fixed-width two-column
 * table. The header has no comment marker, so the parser locates the data first
 * and then matches the header fields above it.
 */

export interface InstrumentValues {
  date?: string
  sample?: string
  operator?: string
  start?: number
  end?: number
  step?: number
  wavelength?: number
  anode?: string
  voltageKv?: number
  currentMa?: number
}

export interface InstrumentText {
  values: InstrumentValues
  headerFields: PatternHeaderField[]
  /** Number of lines above the first accepted data point. */
  headerLineCount: number
  /** 1-based line numbers of the accepted data block. */
  dataStartLine: number
  dataEndLine: number
  x: Float64Array
  y: Float64Array
  warnings: string[]
}

interface DataRow {
  line: number
  x: number
  y: number
}

const NUM = String.raw`[+-]?\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?`
const DATA_ROW = new RegExp(`^\\s*(${NUM})\\s+(${NUM})\\s*$`)
const PADDED_X = /^\s*0\d{2}\.\d/

const HEADER_KEYWORDS = [
  '起始角',
  '终止角',
  '步宽',
  '波长',
  'kv',
  '样品',
  '实验日期',
  '扫描',
  'xrd',
  '2theta',
  '2θ',
  'wavelength',
  'sample',
  'anode',
  'target',
  'scan',
]

function toNumber(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const value = Number(raw.replace(',', '.'))
  return Number.isFinite(value) ? value : undefined
}

function formatNumber(value: number): string {
  return String(Number(value.toFixed(10)))
}

function addField(fields: PatternHeaderField[], key: string, label: string, value: string): void {
  if (!value) return
  if (fields.some((field) => field.key === key)) return
  fields.push({ key, label, value })
}

function parseDataRow(line: string): { x: number; y: number } | null {
  const match = DATA_ROW.exec(line)
  if (!match) return null
  const x = toNumber(match[1])
  const y = toNumber(match[2])
  if (x === undefined || y === undefined) return null
  return { x, y }
}

/** Read one header line into `values` / `fields`. Unknown lines are ignored. */
function ingestHeaderLine(line: string, values: InstrumentValues, fields: PatternHeaderField[]): void {
  const text = line.trim().replace(/^[#;/]+\s*/, '')
  if (!text) return

  const setNumber = (
    key: 'start' | 'end' | 'step' | 'wavelength' | 'voltageKv' | 'currentMa',
    label: string,
    raw: string | undefined,
    suffix: string,
  ) => {
    const value = toNumber(raw)
    if (value === undefined || values[key] !== undefined) return
    values[key] = value
    addField(fields, key, label, `${formatNumber(value)}${suffix}`)
  }

  const setText = (key: 'date' | 'sample' | 'operator', label: string, raw: string | undefined) => {
    const value = (raw ?? '').trim().replace(/^["']|["']$/g, '')
    if (!value || values[key] !== undefined) return
    values[key] = value
    addField(fields, key, label, value)
  }

  let match: RegExpExecArray | null

  if ((match = /^(?:实验日期|测试日期|日期|date|measured)\s*[:=：]\s*(.+)$/i.exec(text))) {
    setText('date', '实验日期', match[1])
    return
  }

  if (/^(?:文件路径|文件名|file(?:\s*path)?)\s*[:=：]/i.test(text)) return

  if ((match = /^(?:样品名称|样品序号|样品编号|样品|sample(?:\s*(?:name|id))?)\s*[:=：]\s*(.*)$/i.exec(text))) {
    setText('sample', '样品', match[1])
    return
  }

  if ((match = /^(?:实验者|操作者|测试人|operator|user)\s*[:=：]\s*(.*)$/i.exec(text))) {
    setText('operator', '实验者', match[1])
    return
  }

  if (
    (match = new RegExp(
      `^(?:起始角(?:度)?|扫描起始角?|start(?:\\s*angle)?|2\\s*θ\\s*start|2\\s*theta\\s*start)\\s*[:=：]\\s*(${NUM})`,
      'i',
    ).exec(text))
  ) {
    setNumber('start', '起始角', match[1], '°')
    return
  }

  if (
    (match = new RegExp(
      `^(?:终止角(?:度)?|扫描终止角?|end(?:\\s*angle)?|stop(?:\\s*angle)?|2\\s*θ\\s*end|2\\s*theta\\s*end)\\s*[:=：]\\s*(${NUM})`,
      'i',
    ).exec(text))
  ) {
    setNumber('end', '终止角', match[1], '°')
    return
  }

  if (
    (match = new RegExp(`^(?:步宽|步长|扫描步宽|step(?:\\s*(?:size|width))?)\\s*[:=：]\\s*(${NUM})`, 'i').exec(text))
  ) {
    setNumber('step', '步宽', match[1], '°')
    return
  }

  if ((match = new RegExp(`^(?:波长|wavelength|lambda|λ)\\s*[:=：]\\s*(${NUM})`, 'i').exec(text))) {
    setNumber('wavelength', '波长', match[1], ' Å')
    return
  }

  if ((match = /^(?:靶材|阳极|靶|anode|target)\s*[:=：]\s*(Cu|Co|Mo|Cr|Fe|Ag)\b/i.exec(text))) {
    if (!values.anode) {
      values.anode = match[1].toUpperCase()
      addField(fields, 'anode', '靶材', `${values.anode} Kα`)
    }
    return
  }

  const kilovolt =
    new RegExp(`^(?:管压|管电压|电压|voltage|kv)\\s*[:=：]\\s*(${NUM})`, 'i').exec(text) ??
    new RegExp(`(${NUM})\\s*kV\\b`, 'i').exec(text)
  const milliampere =
    new RegExp(`^(?:管流|电流|current|ma)\\s*[:=：]\\s*(${NUM})`, 'i').exec(text) ??
    new RegExp(`(${NUM})\\s*mA\\b`, 'i').exec(text)
  if (kilovolt || milliampere) {
    if (kilovolt) setNumber('voltageKv', '管压', kilovolt[1], ' kV')
    if (milliampere) setNumber('currentMa', '管流', milliampere[1], ' mA')
    return
  }

  if ((match = /^(?:扫描速度|扫描速率|speed)\s*[:=：]\s*(.+)$/i.exec(text))) {
    addField(fields, 'speed', '扫描速度', match[1].trim())
    return
  }

  if ((match = /^(?:狭缝|slit|divergence)\s*[:=：]\s*(.+)$/i.exec(text))) {
    addField(fields, 'slit', '狭缝', match[1].trim())
  }
}

function medianStep(x: Float64Array): number {
  const steps: number[] = []
  for (let i = 1; i < x.length; i++) {
    const step = Math.abs(x[i] - x[i - 1])
    if (step > 0) steps.push(step)
  }
  if (!steps.length) return 0
  steps.sort((a, b) => a - b)
  return steps[Math.floor(steps.length / 2)]
}

/**
 * Detect and parse an instrument text export.
 *
 * Returns `null` when the text does not look like an instrument export, so the
 * caller can fall back to the generic table parser.
 */
export function parseInstrumentText(text: string): InstrumentText | null {
  if (!text) return null
  const lines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')

  // Collect runs of two-column rows. A blank or comment line between rows is
  // tolerated; a longer interruption starts a new run.
  const runs: DataRow[][] = []
  let current: DataRow[] = []
  let lastLine = -10
  for (let i = 0; i < lines.length; i++) {
    const row = parseDataRow(lines[i])
    if (!row) continue
    if (!current.length || i - lastLine > 2) {
      if (current.length) runs.push(current)
      current = []
    }
    current.push({ line: i, x: row.x, y: row.y })
    lastLine = i
  }
  if (current.length) runs.push(current)
  if (!runs.length) return null

  runs.sort((a, b) => b.length - a.length)
  const best = runs[0]
  if (!best || best.length < 4) return null

  const headerLineCount = best[0].line
  const headerLines = lines.slice(0, headerLineCount)
  const headerText = headerLines.join('\n')
  const values: InstrumentValues = {}
  const headerFields: PatternHeaderField[] = []
  for (const line of headerLines) ingestHeaderLine(line, values, headerFields)

  if (!values.anode && values.wavelength !== undefined) {
    const anode = ANODES.find((item) => Math.abs(item.ka1 - values.wavelength!) <= 0.01)
    if (anode) values.anode = anode.id
  }

  const padded = best.filter((row) => PADDED_X.test(lines[row.line])).length
  const keywordText = headerText.toLowerCase()
  const keywordHits = HEADER_KEYWORDS.filter((keyword) => keywordText.includes(keyword)).length
  const looksInstrument =
    headerFields.length >= 2 || (best.length >= 8 && padded / best.length >= 0.5) || keywordHits >= 2
  if (!looksInstrument) return null

  const x = Float64Array.from(best, (row) => row.x)
  const y = Float64Array.from(best, (row) => row.y)
  const warnings: string[] = []

  const dataStep = medianStep(x)
  const step = values.step ?? dataStep
  const tolerance = Math.max(Math.abs(step) * 1.5, 0.005)
  if (values.start !== undefined && Math.abs(x[0] - values.start) > tolerance) {
    warnings.push(`表头起始角为 ${formatNumber(values.start)}°，数据首点为 ${formatNumber(x[0])}°`)
  }
  if (values.end !== undefined && Math.abs(x[x.length - 1] - values.end) > tolerance) {
    warnings.push(`表头终止角为 ${formatNumber(values.end)}°，数据末点为 ${formatNumber(x[x.length - 1])}°`)
  }
  if (
    values.step !== undefined &&
    dataStep > 0 &&
    Math.abs(dataStep - values.step) > Math.max(Math.abs(values.step) * 0.01, 1e-6)
  ) {
    warnings.push(`表头步宽为 ${formatNumber(values.step)}°，数据中位步长为 ${formatNumber(dataStep)}°`)
  }

  const otherRuns = runs.filter((run) => run !== best && run.length >= 8)
  if (otherRuns.length) {
    warnings.push(`文件中检测到多段数据，已使用最长的 ${best.length} 点`)
  }

  const trailingLines = lines.slice(best[best.length - 1].line + 1).filter((line) => line.trim()).length
  if (trailingLines && !otherRuns.length) {
    warnings.push(`数据段之后有 ${trailingLines} 行内容未参与计算`)
  }

  return {
    values,
    headerFields,
    headerLineCount,
    dataStartLine: best[0].line + 1,
    dataEndLine: best[best.length - 1].line + 1,
    x,
    y,
    warnings,
  }
}
