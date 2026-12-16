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

export type ChipKind = 'exp' | 'sav' | 'spd' | 'div' | 'spt' | 'add'
export type Step = {
  name: string
  help: string // one line of guide text shown beside the active tab
  tab?: string // guide tab this step belongs to (defaults to name); the purchases share one tab
  num: number
  chip: [ChipKind, string] | null
  label: string
  bar: [number, number] // [expenses, savings]
  green: boolean
  dial?: boolean
  spend?: number
  rows?: number
  hold: number // ms autoplay stays on this step: its animation plus about 3s to read and let the number sink in
  next?: boolean // the day rolls over: the dial turns one day and tomorrow's budget lands on today's leftover
  // what changes once the number has landed: a new caption, and (optionally) the green segment
  land?: { chip: [ChipKind, string]; green?: boolean }
}

export const fmt = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

const spent = (n: number) => PURCHASES.slice(0, n).reduce((s, p) => s + p.amount, 0)

export const STEPS: Step[] = [
  // chip: the quiet gray line under the number, saying what was just applied
  // Income: its 1.2s count-up, then a 0.5s beat before Expenses
  { name: 'Income', hold: 1700, help: 'Start with what you earn this month', num: INCOME, chip: null, label: 'income', bar: [0, 0], green: false },
  { name: 'Expenses', hold: 3800, help: 'Take out rent and bills', num: INCOME - EXPENSES, chip: ['exp', `-${fmt(EXPENSES)}`], label: 'expenses', bar: [EXPENSES, 0], green: false },
  // Savings and Spendable are one step: -$500 counts down, then the caption becomes "spendable this month"
  // while the green segment and its pill fade in.
  { name: 'Savings', hold: 4200, help: 'Set aside savings. The rest is spendable', num: INCOME - EXPENSES - SAVINGS, chip: ['sav', `-${fmt(SAVINGS)}`], label: 'spendable', bar: [EXPENSES, SAVINGS], green: false, land: { chip: ['spd', 'spendable this month'], green: true } },
  { name: `÷ ${DAYS}`, hold: 5000, tab: 'Daily spend', help: 'Split it across the month', num: DAILY, chip: ['div', `÷ ${DAYS} days`], label: 'left today', bar: [EXPENSES, SAVINGS], green: true, dial: true, spend: 0, land: { chip: ['spt', 'left today'] } },
  ...PURCHASES.map((p, i): Step => ({
    name: ['Cortado', "Trader Joe's"][i] ?? p.name,
    tab: 'Transactions',
    help: 'Spend, and today’s number updates',
    num: DAILY - spent(i + 1),
    chip: ['spt', 'left today'], // static during purchases; the pill above the needle names the purchase
    label: 'left today',
    bar: [EXPENSES, SAVINGS],
    green: true,
    dial: true,
    spend: spent(i + 1),
    rows: i + 1,
    hold: i < PURCHASES.length - 1 ? 2000 : 4000, // purchases land close together so Transactions reads as one beat
  })),
  // Next day: purchases clear, the dial turns one day, and $23 left over + $61 lands on the $84 marker.
  { name: 'Next day', hold: 5000, help: 'Whatever’s left rolls into tomorrow', num: DAILY * 2 - spent(PURCHASES.length), chip: ['add', `+${fmt(DAILY)}`], label: 'left today', bar: [EXPENSES, SAVINGS], green: true, dial: true, spend: 0, rows: 0, next: true, land: { chip: ['spt', 'left today'] } },
]

// Guide tabs: one per distinct tab, starting at its first step
export const TABS = STEPS.reduce<{ name: string; help: string; first: number; last: number }[]>((out, st, i) => {
  const name = st.tab ?? st.name, prev = out[out.length - 1]
  if (prev?.name === name) prev.last = i
  else out.push({ name, help: st.help, first: i, last: i })
  return out
}, [])
