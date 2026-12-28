import { mount } from './Doc'

mount('privacy', <>
  <h1>Privacy Policy</h1>
  <p className="updated">Last updated December 28, 2026</p>
  <p className="lede">Left doesn’t collect your data. Your plan and spending stay on your device.</p>

  <h2>What Left stores</h2>
  <p>Left stores the information you enter: your income, recurring expenses, savings goals, and the spending you log, including categories and notes. It’s saved locally on your iPhone and is never sent to me or to anyone else.</p>

  <h2>What Left doesn’t do</h2>
  <ul>
    <li>No accounts or sign-in.</li>
    <li>No bank or card connections.</li>
    <li>No analytics, advertising, or tracking.</li>
    <li>No third-party SDKs that collect data.</li>
    <li>No servers. Left doesn’t make network requests with your data.</li>
  </ul>

  <h2>Beta signup</h2>
  <p>If you sign up for the beta on this website, I keep your email address and the date you signed up, and use them only to contact you about Left. They’re stored with Cloudflare, which hosts this site. To be taken off the list, email me from the <a href="/support/">Support</a> page.</p>

  <h2>Device backups</h2>
  <p>Like most apps, Left’s data is included in your iPhone’s iCloud or computer backups if you have them turned on. Those backups are managed by Apple.</p>

  <h2>Deleting your data</h2>
  <p>Deleting Left removes everything the app stored. There’s no copy anywhere else to request.</p>

  <h2>Contact</h2>
  <p>Questions about privacy? See the <a href="/support/">Support</a> page.</p>
</>)
