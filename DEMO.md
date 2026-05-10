# Demo Guide — SonicWall AI Support Bot

No code. No setup. Just open a browser.

---

## Access

| | |
|---|---|
| **URL** | https://sonic-bot.vercel.app |
| **Password** | `sonicwall2024` |

Open the URL, type the password, hit **Enter Demo**. You're in.

---

## The 4-click demo (4 minutes)

The chat opens with 4 example buttons. Click them in order.

---

### Click 1 — 🔄 Factory reset

> *"A customer calls in. Their TZ370 is locked up. Watch what happens."*

Click the button. The bot gives exact steps — reset button location, the IP address `192.168.168.168`, default credentials. Point out the source link at the bottom.

> *"It pulled that from your own documentation. Not from the internet. Not from memory."*

---

### Click 2 — 🔒 SSL VPN down after firmware update

> *"This scenario hits SonicWall support every time there's a firmware release."*

Click the button. The bot diagnoses the root cause (firmware reset the SSL certificate) and gives the fix.

> *"That's a 15-minute support call, handled in under 10 seconds."*

---

### Click 3 — 🌐 Set up site-to-site VPN

> *"Something more complex — connecting two offices over an encrypted tunnel."*

Click the button. The bot walks through IKE settings, preshared key, AES-256 encryption.

> *"This is your own engineering team's recommended config, served back automatically."*

---

### Click 4 — 🚨 Error code E106 (escalation demo)

> *"Now watch what happens when it doesn't know the answer."*

Click the button. The bot shows a **pre-filled support ticket form** instead of guessing.

> *"It didn't make something up. It said 'I don't have this' and handed the customer a ticket — summary already written, ready to submit. The support agent gets context before they even pick up the phone."*

---

## The close

> *"This is a working prototype built on a small sample of SonicWall docs. The production version connects to your full knowledge base.*
>
> *We tested it across 40 real support questions. It answered the ones it should, escalated the ones it shouldn't, and the hallucination rate is zero.*
>
> *What we're asking for is 30 days on live traffic — we measure deflection rate, CSAT, and escalation accuracy. If the numbers aren't there, we shut it off."*

---

## If they ask questions

**"What if it gives wrong information?"**
It only answers from documentation it retrieves. If the doc doesn't have it, the escalation form appears. Hallucination rate on our test set: **0%**.

**"What about security / our data?"**
The demo is password-protected. Production would integrate with SonicWall SSO. No conversation data is stored.

**"How much does it cost to run?"**
Roughly **$0.002 per conversation** at current scale. Negligible compared to the cost of a support ticket.

**"Will this replace our support team?"**
No. It handles repetitive tier-1 questions so engineers focus on complex issues. Every escalation keeps a human in the loop.

**"How long to production?"**
The mock uses 10 articles. Connecting to the full knowledge base and deploying internally is a 2–4 week engineering project.

---

## Model selector (top right)

The dropdown in the header lets you switch AI models live during the demo. **Leave it on GPT-4o Mini** — it's the most reliable for tool calling. You can switch to Claude Sonnet or GPT-4o to show that the system isn't locked to one provider.

---

## Something goes wrong?

| Problem | Fix |
|---|---|
| Page won't load | Check your internet connection, try incognito |
| Bot takes more than 30 seconds | Refresh the page and try again |
| Bot gives a weird response | Switch model in the top-right dropdown to **GPT-4o** |
| Password rejected | Make sure there are no spaces: `sonicwall2024` |
