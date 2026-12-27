# Design prompt: the original Channel Tracker dashboard (now Studio)

Copy everything below the line into ChatGPT.

---

Design a web app dashboard called **Channel Tracker**, matching the specification below exactly. It is a private, single-owner tool for keeping track of several YouTube channels: what is scheduled on each, what has been published, which planned videos still need an upload, how many videos go out per day (Shorts vs long-form), and day-by-day analytics.

Produce high-fidelity desktop mockups (1280 px wide) of every screen listed, plus the mobile version (375 px) of the Overview. Use the exact colors, sizes, copy and example data given. Where something isn't specified, follow the style of Linear, Vercel and Stripe dashboards: calm, neutral, precise, generous whitespace, hairline borders, one accent color.

## 1. Look and feel

- Modern SaaS. Neutral zinc greys, white surfaces, 1 px hairline borders, very soft shadows, one indigo accent. Pink is used only to mean "Short".
- Flat, no gradients except two subtle exceptions: the account avatar (indigo → violet) and a faint indigo glow at the top of the sign-in page.
- Information-dense but airy. Numbers use tabular figures.
- Light mode only.

## 2. Design tokens

### Colors

| Token          | Hex       | Use                                                  |
| -------------- | --------- | ---------------------------------------------------- |
| primary        | `#4f46e5` | Primary buttons, active icons, links, long-form bars |
| primary strong | `#4338ca` | Primary hover, text on indigo-soft badges            |
| soft           | `#eef0ff` | Indigo-tinted backgrounds, selection                 |
| background     | `#f7f7f8` | Sidebar, table headers, card footers, page tints     |
| panel          | `#ffffff` | Main content area, cards, panels                     |
| sunken         | `#f4f4f5` | Inputs' disabled areas, segmented control track      |
| hover          | `#f1f1f3` | Hover backgrounds                                    |
| border         | `#e7e7ea` | All hairlines                                        |
| border strong  | `#d4d4d8` | Input and secondary button borders                   |
| text           | `#27272a` | Body text                                            |
| text strong    | `#09090b` | Headings, numbers, titles                            |
| muted          | `#71717a` | Secondary text, labels                               |
| muted strong   | `#52525b` | Nav items, tertiary emphasis                         |
| success        | `#15803d` | Positive change, "On track", "Published"             |
| success soft   | `#f0fdf4` | Success badge background (border `#bbf7d0`)          |
| warning        | `#b45309` | "Needs upload", "Full access", warning numbers       |
| warning soft   | `#fffbeb` | Warning badge background (border `#fde68a`)          |
| danger         | `#dc2626` | Negative change, "Overdue", errors                   |
| danger soft    | `#fef2f2` | Danger badge background (border `#fecaca`)           |
| short          | `#db2777` | Shorts (chart bars, dots, badge text)                |
| short soft     | `#fdf2f8` | Short badge background (border `#fbcfe8`)            |

Indigo-soft badges use border `#c7d2fe`.

### Typography

- Font: **Inter** everywhere (with stylistic sets cv11 and ss01). Base 14 px / 1.5. Antialiased.
- Page title 22 px, semibold, letter-spacing −0.02em.
- Panel title 14.5 px semibold, −0.01em. Panel description 13 px muted.
- Stat value 26 px semibold, −0.02em (a smaller 17 px variant for text values like "2 min ago").
- Labels 12–12.5 px medium muted. Section labels in the sidebar: 11 px, uppercase, 0.04em tracking.
- Code/device code: monospace 26 px semibold, 0.14em tracking.

### Shape and depth

- Radius: 6 px (small), 8 px (buttons, inputs), 10 px (menus), 14 px (cards, panels, stat tiles).
- Shadows: xs `0 1px 2px rgba(9,9,11,.05)` on cards and inputs; sm adds `0 1px 3px rgba(9,9,11,.06)` on hover; lg `0 4px 6px -2px rgba(9,9,11,.05), 0 16px 40px -8px rgba(9,9,11,.16)` for menus, dialogs and the sign-in card.
- Focus ring: 3 px `rgba(79,70,229,.18)` plus indigo border.

### Spacing

- Content max width 1160 px, padding 28 px top / 40 px sides.
- Gaps: 12 px between stat tiles, 16 px between cards, 20 px between panels.
- Panel header 16 × 20 px padding with a bottom hairline; panel body 20 px.

## 3. Components

- **Buttons** (34 px tall, 8 px radius, 13.5 px medium, icon + label with 6 px gap): Primary (indigo, white text, slight inner highlight), Secondary (white, strong border, xs shadow), Danger (red), Danger-outline (white, red text, red-tinted border), Ghost (no background, muted text). Small size 28 px.
- **Inputs and selects**: 36 px tall, 8 px radius, strong border, xs shadow, placeholder `#a1a1aa`; focus = indigo border + ring. Label above (13 px medium), hint below (12.5 px muted).
- **Badges / pills**: 22 px tall, fully rounded, 12 px medium, 1 px border, a 6 px colored dot before the text. Variants: On track / Published (green), Scheduled / Uploaded (indigo), Needs upload / Full access (amber), Overdue / Can't reach YouTube (red), Read-only and Private (neutral grey). **Format badges have no dot**: "Short" (pink on pink-soft), "Long-form · 14:29" (grey on sunken), "Processing" (grey).
- **Panel**: white, 1 px border, 14 px radius, xs shadow; header with title + description on the left and optional actions on the right.
- **Stat tile**: white card, 16 × 18 px padding. Row 1: 14 px icon + label (12.5 px muted). Row 2: big number. Row 3 (optional): change vs previous period, e.g. **+234%** (green, semibold) "vs previous 7 days" in muted, or **−63%** in red. Row 4 (optional): hint, e.g. "93% from Shorts". Warning tone turns the number amber.
- **Empty state**: centered; a 40 px rounded-square icon box (white, border, xs shadow) holding an 18 px icon, a semibold title, one 13 px muted line, optional button. Large variant has 64 px vertical padding.
- **Table**: header row on the background tint, 12 px medium muted labels; rows 12 × 16 px padding with hairlines; row hover tint; numeric columns right-aligned with tabular figures.
- **Tabs** (channel pages): text tabs with 15 px icons, a hairline under the whole row, active tab gets a 2 px indigo underline and an indigo icon.
- **Segmented control** (range picker): sunken track with 3 px padding, 9 px radius; options "7 days", "28 days", "90 days"; the active one is a white pill with an xs shadow.
- **Skeletons**: soft grey blocks with a gentle left-to-right shimmer, in the shape of the content they replace (title bar, text lines, stat tiles, panels).
- **Dialog**: 420 px, 14 px radius, lg shadow, backdrop `rgba(9,9,11,.45)` with a slight blur.

## 4. App shell

- Two columns: a **248 px sidebar** and the main area.
- Sidebar: background tint `#f7f7f8`, hairline on the right, sticky full height, 14 × 12 px padding.
  - Top: logo (26 px indigo rounded square, 18 px corner radius on a 64 grid, containing a white rounded rectangle with an indigo play triangle) + "Channel Tracker" (15 px semibold).
  - Section label "WORKSPACE".
  - Nav items (34 px tall, 8 px radius, 13.5 px medium, 16 px icon): **Overview** (layout-dashboard icon), **Channels** (monitor-play icon), **Settings** (gear icon). The active item is a white pill with a hairline border, xs shadow, strong text and an indigo icon.
  - Bottom: account card: 30 px circle avatar with gradient `#6366f1 → #8b5cf6` and white initial "T", then "tester" (13 px medium) over "Owner" (12 px muted), and an up-down chevron on the right. Clicking opens a menu above it with "Settings" and "Sign out".
- Main area: white, content centered at max 1160 px.

## 5. Screens

Use this example data throughout: one channel, **Example Channel**, handle **@examplechannel**, **5.7K subscribers**, posts **Daily**, access **Full access**, state **On track**.

### 5.1 Sign-in

- Full-screen background `#f7f7f8` with a faint indigo radial glow (800 × 400 px, 14% opacity) at the top center.
- Centered 380 px column: 44 px logo, then "Sign in to Channel Tracker" (22 px semibold) and "Keep every channel's uploads on schedule." (muted).
- White card (28 px padding, lg shadow) with Username and Password fields and a full-width primary "Sign in" button. Errors appear as a red-tinted box above the button: "Wrong username or password".
- Under the card: a small lock icon + "Private workspace · owner account only" (12.5 px muted).

### 5.2 Overview

1. **Page header**: "Overview" with "What's scheduled across your channels, and what still needs an upload." On the right, a primary "+ Connect channel" button.
2. **Four stat tiles** in a row:
   - Uploads per day (trending-up icon): **1.4**, "7 Shorts · 3 long-form in 7 days"
   - Scheduled (calendar-clock icon): **6**, "Private videos with a publish time"
   - Need an upload (alert-triangle icon): **0**, "Every channel is on track" (amber number when above 0)
   - Planned, waiting (list-todo icon): **0**, "Planned videos not uploaded yet"
3. **Upload activity** panel (full width). Description: "Across 1 channel: published over the last 7 days, scheduled for the next 7." A summary line: "**1.4** per day (last 7 days) · **7** Shorts · **3** long-form published · **6** scheduled for the next 7 days". Then a **14-day stacked bar chart**:
   - Columns: Mon 30, Tue 1, Wed 2, Thu 3, Fri 4, Sat 5, **Today 6**, Mon 7 … Sun 13 (weekday above, date number below, 13 px muted).
   - Today's column has a soft grey rounded highlight behind it.
   - Bars are 30 px wide with 3 px rounded tops, Shorts (pink) stacked under long-form (indigo); the day's total sits above each bar in 13.5 px semibold.
   - Future days (scheduled) are the same colors at 35% opacity.
   - Example values: Thu 1 long; Fri 1 Short + 1 long; Sat 1 Short; Today 5 Shorts + 1 long; Mon 6 Shorts (scheduled).
   - Legend underneath: pink square "Shorts", indigo square "Long-form", dashed-outline square "Scheduled".
4. **Channel cards** in a responsive grid (min 320 px). Each card:
   - Head: 40 px round channel picture, name (14.5 px semibold), "@examplechannel · 5.7K subscribers" (12.5 px muted), and the state badge on the right.
   - A 2-column facts grid with hairline dividers: Scheduled **6** · Next goes live **in 5 h** · Last published **16 min ago** · Next due **in 2 days** · Uploads per day **1.4** · Last 7 days **7 Shorts · 3 long**. Labels 12 px muted, values 14 px medium.
   - Footer on the background tint: "Daily" on the left, an arrow on the right.
   - Hover: border darkens, shadow grows, card lifts 1 px.
5. **Two panels side by side** (60/40 split):
   - **Upcoming uploads** (description "6 scheduled on YouTube, soonest first."): a **timeline grouped by day**. Day heading row: "**Tomorrow** · Mon, Dec 7" with a grey count pill "6" on the right. Each upload row has:
     - a vertical 2 px grey rail on the left with a 10 px dot per upload (pink for Shorts, indigo for long-form, grey for processing, with a white ring);
     - a 72 px time column: "1:00 AM" (13.5 px semibold) over "in 4 h" (12 px muted);
     - a 112 × 63 px thumbnail, 8 px radius, with a dark duration chip in the bottom-right ("0:11");
     - the title (medium, up to 2 lines), then a meta row: 24 px channel avatar, channel name as an indigo link, and the format badge.
     - Example rows: 1:00 AM "Captain America Saying "Hail Hydra" Will Never Not Be Funny 😂⚡" (Short, 0:11); 6:00 AM "Spider-Man Fanboying Over Bucky's Metal Arm Mid-Fight 😭😂" (Short, 0:06); 11:00 AM "Cap Said "Language!" ONCE and Tony Never Let It Go 😂" (Short); 4:00 PM "Doctor Strange Beat Dormammu by Being the Most Annoying Man Alive 😭🔥" (Short); 5:00 PM "Who Can Actually Beat Doctor Doom?" (Processing, grey placeholder thumbnail); 9:00 PM "Baby Groot Was Asked for a Tiny Fin and Brought Back a WHOLE Desk 😭😂" (Short).
     - When the list is cut off, a dashed hairline and "3 more scheduled after Tue, Dec 8".
   - **Waiting for an upload** ("Planned videos not on YouTube yet."): empty state with a list icon, "Nothing waiting", "Plan videos from a channel's page to track which still need an upload."
6. **Empty overview** (no channels): one large panel with a monitor-play icon, "No channels yet", "Connect a YouTube channel to see what's scheduled and what still needs an upload.", and a primary "+ Connect your first channel" button.

### 5.3 Channels

- Header "Channels" / "Every connected channel. The tracker only reads from YouTube." with "+ Connect channel".
- One panel holding a table. Columns: **Channel** (32 px avatar, bold name, muted "@handle · 5.7K subscribers"), **Rhythm** ("Daily"), **Per day** ("1.4"), **Scheduled** ("6"), **Last published** ("2 min ago"), **Access** (badge), **Status** (badge). The whole row is clickable.

### 5.4 Channel page, tab "Uploads & plans"

1. A small back link "‹ Channels" (13 px muted).
2. Header: 56 px channel picture, the name as the page title, and under it badges "On track", "Full access", then "@examplechannel · 5.7K subscribers". On the right, a secondary "Open on YouTube ↗" button.
3. Tabs: **Uploads & plans** (active) | **Analytics**.
4. Four stat tiles: Uploads per day **1.4** ("7 Shorts · 3 long in 7 days"), Scheduled **6** ("Next goes live in 5 h"), Last published **2 min ago** (small value, "Dec 6, 2026, 8:00 PM"), Next video due **in 2 days** ("Daily"; amber when the channel needs an upload).
5. Two columns: main (flexible) and a 320 px side column.
   - Main:
     - **Upload activity** panel: the same 14-day chart as the Overview, in a narrower layout (22 px bars, 10.5 px labels).
     - **Planned videos** ("Plan what goes out when, then link each plan to its upload."): a tinted form strip with "Video title" (placeholder "Title of the video"), "Goes out on" (date), and a primary "+ Add plan" button. Below, planned rows: title (medium), "Due Dec 6 · [linked video title as link]", a state badge (Needs upload amber / Overdue red / Scheduled indigo / Published green), and actions: small secondary "🔗 Link match" (one-click link to a same-title upload), a small select "Link to upload…", or "Unlink", plus a trash icon button. Delete asks inline: "Delete this planned video? [Delete] [Cancel]". Empty: list icon, "No planned videos yet", "Add one above to track whether it gets uploaded on time."
     - **Scheduled · 6**, **Recently published** and **Private and unlisted**: list rows with an 80 × 45 thumbnail, title (link), "Goes live in 5 h · Dec 7, 2026, 1:00 AM", then the format badge and state badge on the right. Example published rows: "Watch This Before Doomsday: Everything in 14 Minutes" (Long-form · 14:29), "Drax Really Thought He Turned Invisible 😂✨" (Short).
   - Side column:
     - **Settings** ("How the tracker names and paces this channel."): Nickname input (placeholder "Example Channel"), "Posts [1] videos a day", primary Save. A green "Saved." box after saving.
     - **Access**: "Connected with an imported pipeline token, which can also upload. The tracker itself only reads."
     - **Remove channel**: explanation text and a danger-outline "Remove from tracker" button.

### 5.5 Channel page, tab "Analytics"

1. Same back link, header and tabs (Analytics active).
2. A bar: muted text on the left, "Sat, Nov 28 – Fri, Dec 4 · YouTube adds each day 2–3 days late (Pacific time).", and on the right the segmented control **7 days | 28 days | 90 days**.
3. **Five stat tiles**, each with a change vs the previous period:
   - Views **2,133**: **+234%** vs previous 7 days, "93% from Shorts"
   - Watch time (hours) **4.9**: **−63%**
   - Avg. view duration **0:08**: **−89%**
   - Subscribers **0**: **+100%** (net gained minus lost, always shown with a sign, e.g. +3 or −3)
   - Likes **15**: **+400%**
4. **Daily views** panel ("Shorts and long-form views each day."): a stacked bar chart, one bar per day, Shorts (pink) at the bottom and long-form and live (indigo) on top. Y axis with three labels (0, 1.5K, 3K) and dashed light gridlines; about seven date labels along the bottom ("Nov 28", "Nov 29" …). Example: almost nothing until Dec 4, then a tall bar of 2,004 views (1,967 Shorts). Hovering a bar shows "Fri, Dec 4: 2,004 views (1,967 from Shorts)". Legend: "Shorts", "Long-form and live".
5. **Recent uploads** panel: the latest 15 public videos, newest first. Columns: Video (thumbnail, title that opens YouTube in a new tab with a small ↗, "3 days ago" and a Short/Long-form badge), Views (lifetime count with a thin bar against the most viewed in the list), Per day (views since it went public), Likes, Comments. Numbers right-aligned; a dash when YouTube hides a count.
6. **API not enabled** state: one large panel with a plug icon, "Turn on YouTube Analytics", "The YouTube Analytics API is switched off in Google Cloud project 713369018270, which this channel's access belongs to. Turn it on, wait a minute, then reload this page.", and a primary "Open Google Cloud ↗" button.

### 5.6 Settings

- Header "Settings" / "Your sign-in and active sessions."
- Two panels side by side:
  - **Password** ("Signed in as tester. Last changed Dec 6, 2026, 7:42 PM."): Current password, New password (hint "At least 12 characters. A long phrase works well."), Confirm new password, primary "Change password".
  - **Sessions** ("Devices signed in to this workspace."): "This session signed in Dec 6, 2026, 8:01 PM. 1 other session is signed in." and a secondary "Sign out other sessions" button.

### 5.7 Connect channel dialog

- Title "Connect a YouTube channel" with "Read-only: the tracker can see uploads, never change them." and a close ✕.
- Body: "Open Google's page, sign in with the account that owns the channel, choose the channel, and enter this code:", then a dashed-border box with the code **ABCD-EFGH** (monospace) and a copy icon, a full-width primary "Open Google ↗" button, and a small spinner with "Waiting for you to confirm at Google…".
- Success state: a green box "Example Channel is connected." and a secondary "Done".

### 5.8 Loading and errors

- Every data page has a skeleton in its exact layout (title bar, text line, four or five stat-tile blocks, panel blocks).
- Error page: a centered card "Something went wrong" / "This page couldn't load. Try again in a moment." with a primary "Try again".
- 404: "Page not found" / "There's nothing at this address." with "Go home".

## 6. Responsive

- Under 1080 px: stat tiles go 2 per row; side-by-side panels and the channel page's side column stack into one column.
- Under 760 px (mobile, 375 px):
  - The sidebar becomes a top bar: logo and name on the left, the avatar on the right (without name and role), and the three nav items as a row of pills underneath.
  - Page header actions move under the title.
  - The add-plan form stacks.
  - Timeline thumbnails are hidden; the time column narrows to 60 px.
  - Table columns other than Channel/Day, Views and Status are hidden.

## 7. Accessibility and motion

- Text and badge colors meet WCAG AA on their backgrounds.
- Visible 2 px indigo focus outline (2 px offset) on everything focusable.
- Charts have a text description; the icon-only trash button has a label.
- Hover transitions 120–150 ms; skeleton shimmer 1.4 s; respect reduced motion (no animations).

## 8. Deliverables

1. Mockups of: Sign-in, Overview (with data), Overview (empty), Channels, Channel page "Uploads & plans", Channel page "Analytics" (with data and the "turn on" state), Settings, the Connect dialog, and Overview on mobile.
2. A component sheet showing every button, input, badge, stat tile, panel, table row, timeline row, empty state, tab and segmented control.
3. The color and type tokens as a style guide.
