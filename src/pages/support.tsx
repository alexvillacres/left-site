import { mount } from './Doc'

mount('support', <>
  <h1>Support</h1>
  <p className="lede">Left is made by one person. Email <a href="mailto:hello@alexvillacres.com?subject=Left%20support">hello@alexvillacres.com</a> and you’ll get a reply, usually within a couple of days.</p>

  <h2>How is today’s balance calculated?</h2>
  <p>Your spendable amount (income minus recurring expenses and savings) is split evenly across the month. Each day adds one day’s share, and what you log comes off. It’s based on your plan, not your bank balance.</p>

  <h2>I started mid-month. Why is my balance small?</h2>
  <p>Left counts from the first day you plan, so earlier days don’t add allowance. Your daily amount stays the same.</p>

  <h2>What happens at the end of the month?</h2>
  <p>Your plan carries into the next month. Repeating income comes along; anything else asks for this month’s amount first.</p>

  <h2>Can I fix a mistake?</h2>
  <p>Yes. Tap any entry in Activity to edit or delete it.</p>

  <h2>Does Left sync between devices?</h2>
  <p>Not today. Everything stays on the iPhone where you entered it.</p>
</>)
