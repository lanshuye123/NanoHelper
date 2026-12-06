import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseInstrumentText } from '@/core/io/instrument'
import { buildXy, parseTabular } from '@/core/io/xy'
import { hasErrors, validateForJade } from '@/core/pipeline/validate'
import { importDataFile } from '@/services/importData'

function instrumentText(count = 100, end = 22): string {
  const lines = [
    '实验日期:2026/9/22',
    '文件路径:D:\\lab\\TiO2.txt',
    '样品序号:T200',
    '实验者:User',
    '起始角= 20',
    `终止角= ${end}`,
    '步宽= 0.02',
    '波长=1.54056',
    ' 40 kV,  30 mA',
  ]
  for (let i = 0; i < count; i++) {
    const x = 20 + i * 0.02
    lines.push(`${x.toFixed(4).padStart(8, '0')} ${100 + (i % 7)}`)
  }
  return lines.join('\n')
}

describe('instrument header matching', () => {
  it('locates the numeric block and reads the free-form header', () => {
    const hit = parseInstrumentText(instrumentText())
    expect(hit).not.toBeNull()
    expect(hit!.x.length).toBe(100)
    expect(hit!.x[0]).toBeCloseTo(20, 8)
    expect(hit!.y[0]).toBe(100)
    expect(hit!.dataStartLine).toBe(10)
    expect(hit!.values.start).toBe(20)
    expect(hit!.values.end).toBe(22)
    expect(hit!.values.step).toBe(0.02)
    expect(hit!.values.wavelength).toBeCloseTo(1.54056, 8)
    expect(hit!.values.voltageKv).toBe(40)
    expect(hit!.values.currentMa).toBe(30)
    expect(hit!.values.sample).toBe('T200')
    expect(hit!.values.anode).toBe('Cu')
    expect(hit!.headerFields.map((field) => field.key)).toEqual([
      'date',
      'sample',
      'operator',
      'start',
      'end',
      'step',
      'wavelength',
      'voltageKv',
      'currentMa',
    ])
    expect(hit!.warnings).toEqual([])
  })

  it('warns when the header range no longer matches the data', () => {
    const hit = parseInstrumentText(instrumentText(100, 30))
    expect(hit).not.toBeNull()
    expect(hit!.warnings.some((warning) => warning.includes('终止角'))).toBe(true)
  })

  it('leaves ordinary two-column tables to the generic parser', () => {
    const generic = ['x y', ...Array.from({ length: 40 }, (_, i) => `${i} ${i * 2}`)].join('\n')
    expect(parseInstrumentText(generic)).toBeNull()
    expect(parseInstrumentText('2theta,intensity\n10,100\n10.1,120\n')).toBeNull()
  })

  it('uses whitespace even when a header line contains a comma', () => {
    const table = parseTabular('实验日期:2026/9/22\n 40 kV,  30 mA\n20.0 100\n20.02 120\n')
    expect(table.columns[0]).toEqual([20, 20.02])
    expect(table.columns[1]).toEqual([100, 120])
  })
})

describe('real instrument export', () => {
  const fixture = resolve(process.cwd(), 'tests/fixtures/xrd-instrument/TiO2-200C.txt')

  it('imports a GBK-encoded instrument file end to end', async () => {
    const bytes = readFileSync(fixture)
    const file = new File([new Uint8Array(bytes)], 'TiO2-200C.txt')
    const result = await importDataFile(file)

    expect(result.encoding).toBe('gbk')
    expect(result.format).toBe('XRD 仪器文本')
    expect(result.pattern).toBeDefined()
    const pattern = result.pattern!
    expect(pattern.x.length).toBe(3000)
    expect(pattern.x[0]).toBeCloseTo(20.02, 8)
    expect(pattern.x[pattern.x.length - 1]).toBeCloseTo(80, 8)
    expect(pattern.meta.xLabel).toBe('2θ')
    expect(pattern.meta.xUnit).toBe('°')
    expect(pattern.meta.yLabel).toBe('Counts')
    expect(pattern.meta.wavelength).toBeCloseTo(1.54056, 8)
    expect(pattern.meta.anode).toBe('Cu')
    expect(pattern.meta.headerFields?.some((field) => field.label === '实验日期')).toBe(true)
    expect(pattern.meta.headerFields?.some((field) => field.label === '管流')).toBe(true)
    expect(result.warnings.some((warning) => warning.includes('GBK'))).toBe(true)
    expect(result.warnings.some((warning) => warning.includes('表头'))).toBe(false)
  })

  it('writes a Jade-readable XY with the matched header as comments', async () => {
    const bytes = readFileSync(fixture)
    const result = await importDataFile(new File([new Uint8Array(bytes)], 'TiO2-200C.txt'))
    const pattern = result.pattern!
    const text = buildXy(pattern, {
      lineEnding: '\r\n',
      headerLines: ['sample: TiO2-200C', 'wavelength: 1.54056'],
    })
    const lines = text.split('\r\n').filter(Boolean)
    expect(lines[0]).toBe('# sample: TiO2-200C')
    expect(lines[1]).toBe('# wavelength: 1.54056')
    expect(lines.length).toBe(3002)
    expect(hasErrors(validateForJade(pattern))).toBe(false)
  })
})
