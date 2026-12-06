const CRYSTAL_SYSTEM_LABELS: Record<string, string> = {
  triclinic: '三斜',
  monoclinic: '单斜',
  orthorhombic: '正交',
  tetragonal: '四方',
  trigonal: '三方',
  hexagonal: '六方',
  cubic: '立方',
}

/** Chinese label for a crystal-system name returned by the space-group data. */
export function crystalSystemLabel(value: string | undefined | null): string {
  if (!value) return '—'
  return CRYSTAL_SYSTEM_LABELS[value.toLowerCase()] ?? value
}
