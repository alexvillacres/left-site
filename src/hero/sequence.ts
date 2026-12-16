// Sample numbers for the hero story. Change these and the whole sequence follows.
export const INCOME = 4200
export const EXPENSES = 1800
export const SAVINGS = 500
export const DAYS = 31
export const DAILY = Math.round((INCOME - EXPENSES - SAVINGS) / DAYS) // 61

export const PURCHASES = [
  { name: 'Morning cortado', amount: 5, icon: 'cup' },
  { name: "Trader Joe's", amount: 33, icon: 'apple' },
] as const

export type ChipKind = 'exp' | 'sav' | 'spd' | 'div' | 'spt'
export type Step = {
  name: string
  num: number
  chip: [ChipKind, string] | null
  label: string
  bar: [number, number] // [expenses, savings]
  green: boolean
  dial?: boolean
  spend?: number
  rows?: number
  // what changes once the number has landed: a new caption, and (optionally) the green segment
  land?: { chip: [ChipKind, string]; green?: boolean }
}

export const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

const spent = (n: number) => PURCHASES.slice(0, n).reduce((s, p) => s + p.amount, 0)

export const STEPS: Step[] = [
  // chip: the quiet gray line under the number, saying what was just applied
  { name: 'Income', num: INCOME, chip: null, label: 'income', bar: [0, 0], green: false },
  { name: 'Expenses', num: INCOME - EXPENSES, chip: ['exp', `-${fmt(EXPENSES)}`], label: 'expenses', bar: [EXPENSES, 0], green: false },
  // Savings and Spendable are one step: -$500 counts down, then the caption becomes "spendable this month"
  // while the green segment and its pill fade in.
  { name: 'Savings', num: INCOME - EXPENSES - SAVINGS, chip: ['sav', `-${fmt(SAVINGS)}`], label: 'spendable', bar: [EXPENSES, SAVINGS], green: false, land: { chip: ['spd', 'spendable this month'], green: true } },
  { name: `÷ ${DAYS}`, num: DAILY, chip: ['div', `÷ ${DAYS} days`], label: 'left today', bar: [EXPENSES, SAVINGS], green: true, dial: true, spend: 0, land: { chip: ['spt', 'left today'] } },
  ...PURCHASES.map((p, i): Step => ({
    name: ['Cortado', "Trader Joe's"][i] ?? p.name,
    num: DAILY - spent(i + 1),
    chip: ['spt', 'left today'], // static during purchases; the pill above the needle names the purchase
    label: 'left today',
    bar: [EXPENSES, SAVINGS],
    green: true,
    dial: true,
    spend: spent(i + 1),
    rows: i + 1,
  })),
]
