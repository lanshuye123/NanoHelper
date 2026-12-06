import { ANODES } from '@/core/diffraction/scattering'
import { parseDif, blockToPattern } from '@/core/io/dif'
import { parseInstrumentText, type InstrumentText } from '@/core/io/instrument'
import { parseXrdml } from '@/core/io/xrdml'
import { parseTabular, patternFromTwoColumns } from '@/core/io/xy'
import type { Pattern, PatternMeta } from '@/core/pipeline/types'
import { readFileText } from '@/utils/download'

export interface ImportResult {
  kind: 'pattern' | 'table' | 'dif'
  pattern?: Pattern
  format: string
  fileName: string
  warnings: string[]
  headers: string[]
  encoding?: string
  columns?: number[][]
  difText?: string
}

export function inferMeta(
  headers: string[],
  x: ArrayLike<number>,
  y: ArrayLike<number>,
  fileName: string,
): PatternMeta {
  const header = headers.join(' ').toLowerCase()
  let xMin = Infinity
  let xMax = -Infinity
  for (let i = 0; i < x.length; i++) {
    if (x[i] < xMin) xMin = x[i]
    if (x[i] > xMax) xMax = x[i]
  }
  let xLabel = 'X'
  let xUnit = ''
  if (/2\s*theta|2θ|two.?theta/.test(header)) {
    xLabel = '2θ'
    xUnit = '°'
  } else if (/raman/.test(header)) {
    xLabel = 'Raman shift'
    xUnit = 'cm⁻¹'
  } else if (/wavenumber|wave.?number|\bir\b/.test(header)) {
    xLabel = 'Wavenumber'
    xUnit = 'cm⁻¹'
  } else if (/temperature|temp\b/.test(header)) {
    xLabel = 'Temperature'
    xUnit = '°C'
  } else if (xMin >= 0 && xMax <= 140) {
    xLabel = '2θ'
    xUnit = '°'
  }
  const yLabel = /count/.test(header)
    ? 'Counts'
    : /transmitt/.test(header)
      ? 'Transmittance'
      : /mass|weight|tga/.test(header)
        ? 'Mass'
        : 'Intensity'
  const yUnit = /count/.test(header)
    ? 'counts'
    : /transmitt/.test(header)
      ? '%'
      : /mass|weight|tga/.test(header)
        ? '%'
        : 'a.u.'
  return {
    xLabel,
    xUnit,
    yLabel,
    yUnit,
    sourceFile: fileName,
    wavelength: xLabel === '2θ' ? 1.54056 : undefined,
    anode: xLabel === '2θ' ? 'Cu' : undefined,
  }
}

function sortIfNeeded(pattern: Pattern, warnings: string[]): Pattern {
  let sorted = true
  for (let i = 1; i < pattern.x.length; i++) {
    if (pattern.x[i] < pattern.x[i - 1]) {
      sorted = false
      break
    }
  }
  if (sorted) return pattern
  const order = Array.from({ length: pattern.x.length }, (_, i) => i).sort((a, b) => pattern.x[a] - pattern.x[b])
  warnings.push('X 轴不是单调递增的，已按 X 排序后导入')
  return {
    x: Float64Array.from(order, (i) => pattern.x[i]),
    y: Float64Array.from(order, (i) => pattern.y[i]),
    meta: pattern.meta,
  }
}

function patternFromInstrument(hit: InstrumentText, fileName: string): Pattern {
  let xMin = Infinity
  let xMax = -Infinity
  let integerCounts = true
  for (let i = 0; i < hit.x.length; i++) {
    const x = hit.x[i]
    if (x < xMin) xMin = x
    if (x > xMax) xMax = x
    if (Math.abs(hit.y[i] - Math.round(hit.y[i])) > 1e-9) integerCounts = false
  }
  const diffraction = xMin >= 0 && xMax <= 140
  const wavelength = hit.values.wavelength ?? (diffraction ? 1.54056 : undefined)
  const anode =
    hit.values.anode ??
    (wavelength === undefined ? undefined : ANODES.find((item) => Math.abs(item.ka1 - wavelength) <= 0.01)?.id)
  return {
    x: new Float64Array(hit.x),
    y: new Float64Array(hit.y),
    meta: {
      xLabel: diffraction ? '2θ' : 'X',
      xUnit: diffraction ? '°' : '',
      yLabel: integerCounts ? 'Counts' : 'Intensity',
      yUnit: integerCounts ? 'counts' : 'a.u.',
      wavelength,
      anode,
      sourceFile: fileName,
      headerFields: hit.headerFields,
    },
  }
}

function instrumentImport(hit: InstrumentText, fileName: string, warnings: string[], encoding?: string): ImportResult {
  const pattern = sortIfNeeded(patternFromInstrument(hit, fileName), warnings)
  return {
    kind: 'pattern',
    pattern,
    format: pattern.meta.xLabel === '2θ' ? 'XRD 仪器文本' : '仪器文本',
    fileName,
    warnings,
    headers: hit.headerFields.map((field) => `${field.label}: ${field.value}`),
    encoding,
  }
}

function parseTextImport(
  text: string,
  fileName: string,
  extraWarnings: string[],
  encoding: string | undefined,
  formatHint: string,
): ImportResult {
  const instrument = parseInstrumentText(text)
  if (instrument) {
    return instrumentImport(instrument, fileName, [...extraWarnings, ...instrument.warnings], encoding)
  }

  const table = parseTabular(text)
  const warnings = [...extraWarnings, ...table.warnings]
  const headers = table.headers
  const twoColumn = patternFromTwoColumns(text, {
    xLabel: 'X',
    xUnit: '',
    yLabel: 'Intensity',
    yUnit: 'a.u.',
    sourceFile: fileName,
  })
  const meta = inferMeta(headers, twoColumn.pattern.x, twoColumn.pattern.y, fileName)
  const pattern = sortIfNeeded({ ...twoColumn.pattern, meta }, warnings)
  return {
    kind: table.columns.length > 2 ? 'table' : 'pattern',
    pattern,
    format: formatHint,
    fileName,
    warnings,
    headers,
    encoding,
    columns: table.columns,
  }
}

export async function importDataFile(file: File): Promise<ImportResult> {
  const name = file.name
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  const { text, encoding, warnings: encodingWarnings } = await readFileText(file)

  if (ext === 'dif') {
    const dif = parseDif(text)
    const block = dif.blocks.find((b) => b.role === 'raw') ?? dif.blocks[0]
    const pattern = blockToPattern(block)
    return {
      kind: 'dif',
      pattern,
      format: 'Jade DIF',
      fileName: name,
      warnings: [...encodingWarnings, ...dif.warnings, ...block.warnings],
      headers: [],
      encoding,
      difText: text,
    }
  }

  if (ext === 'xrdml') {
    const data = parseXrdml(text)
    const meta: PatternMeta = {
      xLabel: '2θ',
      xUnit: '°',
      yLabel: 'Counts',
      yUnit: 'counts',
      wavelength: data.wavelength ?? 1.54056,
      anode: 'Cu',
      sourceFile: name,
    }
    const pattern = sortIfNeeded({ x: data.x, y: data.y, meta }, data.warnings)
    return {
      kind: 'pattern',
      pattern,
      format: 'XRDML',
      fileName: name,
      warnings: [...encodingWarnings, ...data.warnings],
      headers: [],
      encoding,
    }
  }

  if (ext === 'cif' || ext === 'mcif') {
    throw new Error('CIF 是晶体结构文件，请到「晶体结构」页面导入')
  }

  const formatHint =
    ext === 'csv' ? 'CSV' : ext === 'tsv' ? 'TSV' : ext === 'xy' ? 'XY' : ext === 'xrdml' ? 'XRDML' : '文本表格'
  return parseTextImport(text, name, encodingWarnings, encoding, formatHint)
}

export function importDataText(text: string, fileName = 'pasted.txt'): ImportResult {
  return parseTextImport(text, fileName, [], undefined, '粘贴文本')
}

/** Build a pattern from an arbitrary pair of columns (column mapping UI). */
export function patternFromColumns(columns: number[][], xIndex: number, yIndex: number, meta: PatternMeta): Pattern {
  const x = columns[xIndex] ?? []
  const y = columns[yIndex] ?? []
  const n = Math.min(x.length, y.length)
  return {
    x: Float64Array.from(x.slice(0, n)),
    y: Float64Array.from(y.slice(0, n)),
    meta,
  }
}
