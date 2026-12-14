export type ProductGroup = "Flagship" | "Semester" | "Planning" | "Practice";

export type Product = {
  slug: string;
  name: string;
  group: ProductGroup;
  tagline: string;
  summary: string;
  price: string | null;
  payhip: string | null;
  featured: boolean;
  description: string;
  audience: string[];
  features: { title: string; detail: string }[];
  steps: { title: string; detail: string }[];
  walkthrough: { label: string; detail: string }[];
  digital: string;
  printUse: string;
  cover: string | null;
  demoVideo: string | null;
};

export const GROUPS: { id: ProductGroup; title: string; lede: string }[] = [
  {
    id: "Flagship",
    title: "Smart Cedi 2026 Edition",
    lede: "The main book. Start here if you want the full Smart Cedi way of thinking about money while you are still a student.",
  },
  {
    id: "Semester",
    title: "Semester Trackers",
    lede: "One semester, one system. Pick the edition that matches how your university reports results.",
  },
  {
    id: "Planning",
    title: "Planners",
    lede: "Week, day and budget. Smaller tools for the decisions that show up before the next lecture.",
  },
  {
    id: "Practice",
    title: "Workbook and Sales Tracker",
    lede: "Practice the ideas, or track what a student business actually made.",
  },
];

export const PRODUCTS: Product[] = [
  {
    slug: "smart-cedi-2026",
    name: "Smart Cedi 2026 Edition",
    group: "Flagship",
    tagline: "The main book for this academic year.",
    summary:
      "A practical guide for Ghanaian university students who want clearer decisions about money while school is still in session.",
    price: "GH₵40",
    payhip: "https://payhip.com/b/gi7U1",
    featured: true,
    cover: "/products/smart-cedi-2026.jpg",
    demoVideo: "/video/walkthrough.mp4",
    description:
      "The 2026 Edition is the flagship Smart Cedi book. The Workbook was written as its practice companion — this is the main text. It is for the student juggling lectures, a limited allowance and decisions that do not wait for graduation: how money comes in, where it goes, what to protect, and how to think about saving and investing without pretending you have a salary.",
    audience: [
      "First-years who want a system before small leaks become the habit",
      "Continuing students who are tired of reconstructing the month from Mobile Money alerts",
      "Final-years thinking about the first year after campus with something more solid than hope",
    ],
    features: [
      {
        title: "Written for campus, not a foreign template",
        detail:
          "The situations are student situations in Ghana: allowance, data, transport, giving, and the gap between what a textbook budget assumes and what a semester actually costs.",
      },
      {
        title: "One picture of your money",
        detail:
          "Earning, spending, saving and protecting money are treated as one decision system, not four unrelated tips.",
      },
      {
        title: "A path into practice",
        detail:
          "When you want to write, calculate and decide — not only read — the Smart Cedi Workbook is the companion built for that.",
      },
      {
        title: "Usable this semester",
        detail:
          "It is a 2026 edition, meant to be used while you are in school, not stored for a future version of you.",
      },
    ],
    steps: [
      {
        title: "Get the file",
        detail: "Buy on Payhip and download the 2026 Edition to your phone or laptop.",
      },
      {
        title: "Read one decision at a time",
        detail: "Work through the book in the order that matches the money question you actually have.",
      },
      {
        title: "Move it into the week",
        detail: "Use a planner or the Workbook to turn a chapter into something you do before the month ends.",
      },
    ],
    walkthrough: [
      {
        label: "Opening pages",
        detail: "How the book is organised and how to use it beside lectures, not instead of them.",
      },
      {
        label: "A money decision",
        detail: "A representative spread showing how a student choice is framed.",
      },
      {
        label: "What to do next",
        detail: "Where the book hands you off to the Workbook or a planner.",
      },
    ],
    digital:
      "Read it on your phone between classes or on a laptop in the evening. Keep the file in a folder you will actually reopen. No account and no app install are required.",
    printUse:
      "Print the sections you are working through. A paper copy is useful when you want to mark pages and you do not want another tab open during a study block.",
  },
  {
    slug: "semester-tracker-cgpa",
    name: "Semester Tracker — CGPA Edition",
    group: "Semester",
    tagline: "Finish the semester with a grade-point record you can actually see.",
    summary:
      "Plan courses, weeks and recovery, and keep a CGPA-style view of how this semester affects your cumulative result.",
    price: "GH₵35",
    payhip: "https://payhip.com/b/HPzwm",
    featured: true,
    cover: "/products/semester-tracker-cgpa.jpg",
    demoVideo: null,
    description:
      "The CGPA Edition is the current Smart Cedi Semester Tracker. It gives a Ghanaian university student one place to set semester goals, organise courses, follow a timetable, check weekly progress, and reset at mid-semester. The result record is built for schools that use a Cumulative Grade Point Average — a grade-point score, not a percentage weighted average.",
    audience: [
      "Students whose results are reported as a GPA or CGPA",
      "Anyone who starts strong and then loses the middle of the semester",
      "Students who want a recovery plan instead of a guilty rewrite in week twelve",
    ],
    features: [
      {
        title: "Semester goals",
        detail: "Name what this semester is for before the timetable fills itself.",
      },
      {
        title: "Courses and a timetable",
        detail: "List each course, the goal for that course, and the week you will actually follow.",
      },
      {
        title: "Progress, not vibes",
        detail: "A weekly check so you can tell the difference between busy and on track.",
      },
      {
        title: "Mid-semester reset",
        detail: "A structured reflection when the first half did not go to plan.",
      },
      {
        title: "Recovery plan",
        detail: "If you are behind, the tracker asks what will change — not only how you feel about it.",
      },
      {
        title: "CGPA working record",
        detail:
          "Space to record grade points and credits the way a CGPA is built, so this semester is visible against your cumulative result.",
      },
    ],
    steps: [
      {
        title: "Set the semester",
        detail: "Write the goal, the courses and the non-negotiable weeks before lectures blur together.",
      },
      {
        title: "Run the week",
        detail: "Use the weekly pages to mark what was studied, what slipped, and what moves forward.",
      },
      {
        title: "Score it honestly",
        detail: "Update the CGPA working record when results or continuous assessments come in.",
      },
      {
        title: "Reset or recover",
        detail: "At mid-semester, use the reflection. If you are behind, write the recovery plan the same day.",
      },
    ],
    walkthrough: [
      {
        label: "Semester setup",
        detail: "Goals, course list and the personal timetable.",
      },
      {
        label: "A working week",
        detail: "How a normal teaching week is tracked.",
      },
      {
        label: "CGPA record",
        detail: "Where grade points and credits are written down.",
      },
      {
        label: "Reset and recovery",
        detail: "The mid-semester pages and the plan for getting back on track.",
      },
    ],
    digital:
      "Open the PDF on your phone after class and update the week while you still remember it. Fields can be typed and checkboxes ticked on screen. Save a copy with your name in the file.",
    printUse:
      "Print the semester setup and the weekly pages if you plan better on paper. The layout is meant to stay clean at a campus print shop — bring the file on your phone and print only the block you are using.",
  },
  {
    slug: "semester-tracker-cwa",
    name: "Semester Tracker — CWA Edition",
    group: "Semester",
    tagline: "The same semester system, scored the way a CWA is scored.",
    summary:
      "For students whose university reports a Cumulative Weighted Average rather than a grade-point average.",
    price: "GH₵35",
    payhip: "https://payhip.com/b/TvWqo",
    featured: false,
    cover: "/products/semester-tracker-cwa.jpg",
    demoVideo: null,
    description:
      "Some Ghanaian universities do not use a CGPA. They report a Cumulative Weighted Average — a percentage-style weighted score of your marks. KNUST is the best-known example. The CWA Edition keeps the Smart Cedi semester structure: goals, courses, timetable, weekly progress, mid-semester reset and recovery. The result pages are for a weighted-average record, not a 4-point grade scale. It is a different file from the CGPA Edition.",
    audience: [
      "Students on a CWA system, including KNUST",
      "Anyone who has tried to force CWA marks into a GPA template and given up",
      "Students who want the semester planned and the weighted score visible in the same file",
    ],
    features: [
      {
        title: "Semester structure you can repeat",
        detail: "Goals, courses, timetable, weekly tracking, reset and recovery — the same spine as the CGPA Edition.",
      },
      {
        title: "Weighted marks, not grade points",
        detail: "The record follows a CWA: course marks weighted by credit hours, expressed as a cumulative average.",
      },
      {
        title: "A mid-semester truth check",
        detail: "See whether the average you want is still mathematically available before the final stretch.",
      },
      {
        title: "Separate from the CGPA file",
        detail: "This is not a renamed copy of the other tracker. Do not buy the CGPA Edition if your school reports a CWA.",
      },
    ],
    steps: [
      {
        title: "Confirm your system",
        detail: "Check a past transcript. If it shows a CWA or weighted average, this is the edition.",
      },
      {
        title: "Set courses and credits",
        detail: "Enter each course with its credit hours so the weighting is real.",
      },
      {
        title: "Track the semester",
        detail: "Use the weekly pages the same way you would any Smart Cedi semester tracker.",
      },
      {
        title: "Update the average",
        detail: "When a mark lands, record it against the credit weight instead of converting it into a guess GPA.",
      },
    ],
    walkthrough: [
      {
        label: "Course and credit setup",
        detail: "Where each course and its weight is listed.",
      },
      {
        label: "Weekly academic plan",
        detail: "The pages that keep the semester from going quiet in the middle.",
      },
      {
        label: "CWA working record",
        detail: "How marks and credit weights are written.",
      },
    ],
    digital:
      "Open the PDF on your phone, tablet or laptop. Fields can be typed and checkboxes ticked on screen. Save a copy with your name in the file.",
    printUse:
      "Print the setup pages, the CWA record and the weekly pages you are using. The file is print-ready, like the CGPA Edition. Do not print the CGPA Edition and relabel it — the result pages are different.",
  },
  {
    slug: "weekly-planner",
    name: "Weekly Planner",
    group: "Planning",
    tagline: "Plan the week. Manage the money. Make the progress.",
    summary:
      "One practical week for lectures, assignments, spending and the few goals that actually matter.",
    price: "GH₵20",
    payhip: "https://payhip.com/b/GxBOA",
    featured: true,
    cover: "/products/weekly-planner.jpg",
    demoVideo: null,
    description:
      "University weeks fill themselves: lectures, assignments, deadlines, personal goals, spending, and everything happening off campus. The Smart Cedi Weekly Planner — 2026 Edition is one place to organise that week. You do not need a perfect week. You need an intentional one.",
    audience: [
      "Students whose week only becomes visible on Sunday night",
      "Anyone balancing a course load with a small income or allowance",
      "People who want academics and money on the same page, not in two abandoned apps",
    ],
    features: [
      {
        title: "Academic planning",
        detail: "Study priorities, courses, assignments and the academic tasks that cannot slip.",
      },
      {
        title: "Money planning",
        detail: "A weekly money plan and a record of what you actually spent.",
      },
      {
        title: "Goals and priorities",
        detail: "A short list of what the week is for, so urgency does not choose for you.",
      },
      {
        title: "A student week, not a corporate one",
        detail: "Built around the shape of a Ghanaian university week, including life outside the lecture hall.",
      },
    ],
    steps: [
      {
        title: "Name the week",
        detail: "Before Monday, write the academic priorities and the money you have to work with.",
      },
      {
        title: "Assign the days",
        detail: "Put study, deadlines and known costs on the days they belong to.",
      },
      {
        title: "Close the week",
        detail: "Mark what moved, what you spent, and the one thing next week must carry.",
      },
    ],
    walkthrough: [
      {
        label: "Week setup",
        detail: "Priorities, academic tasks and the money plan.",
      },
      {
        label: "The seven days",
        detail: "How a single day is laid out inside the week.",
      },
      {
        label: "Week review",
        detail: "The close-of-week check on progress and spending.",
      },
    ],
    digital:
      "Fill the week on your phone. A PDF this size is light enough to keep offline. Duplicate the file each week so you keep a record instead of overwriting the only copy.",
    printUse:
      "Print one week at a time and keep it in a notebook or on a desk. Writing the plan by hand is part of using it, not a fallback.",
  },
  {
    slug: "daily-planner",
    name: "Daily Planner",
    group: "Planning",
    tagline: "One day, written down before it spends you.",
    summary:
      "A single-day page for classes, the one academic priority, money in and out, and a short evening note.",
    price: "GH₵15",
    payhip: "https://payhip.com/b/Ep79H",
    featured: false,
    cover: "/products/daily-planner.jpg",
    demoVideo: null,
    description:
      "The Daily Planner is the smaller companion to the Weekly Planner. It is for the student who loses the day inside the week: the lecture that was not prepared, the GH₵40 that left without a reason, the task that was urgent at 8am and invisible by 4pm. The file is a week of daily pages — timetable, a plan for each day, academic prep, habits and a weekly review.",
    audience: [
      "Students who plan in weeks but still lose the day",
      "Anyone who wants a short evening review instead of a new personality",
      "People already using the Weekly Planner who want a finer page",
    ],
    features: [
      {
        title: "Today’s classes and tasks",
        detail: "What is on the timetable and what has to leave your head before night.",
      },
      {
        title: "One academic priority",
        detail: "The single study outcome that makes the day count, even if everything else is noisy.",
      },
      {
        title: "Money in and out",
        detail: "A same-day note of what came in and what left, in cedis, before you forget.",
      },
      {
        title: "Evening close",
        detail: "A few lines on what happened, so tomorrow does not start from zero.",
      },
    ],
    steps: [
      {
        title: "Write it in the morning",
        detail: "Classes, the priority, and the money you expect to touch today.",
      },
      {
        title: "Mark it as it happens",
        detail: "Tick tasks and note spending when it happens, not from memory at midnight.",
      },
      {
        title: "Close it at night",
        detail: "Three lines: done, spent, carry forward.",
      },
    ],
    walkthrough: [
      {
        label: "Morning block",
        detail: "Classes, priority and the plan for the money.",
      },
      {
        label: "During the day",
        detail: "Tasks and spending notes.",
      },
      {
        label: "Evening close",
        detail: "The short review that feeds the next day.",
      },
    ],
    digital:
      "Designed to be opened on your phone. Type into the day you are living, or tick the boxes on screen, and keep a copy for that week.",
    printUse:
      "Print a week of daily pages and use them beside the Weekly Planner. The file is print-ready.",
  },
  {
    slug: "budget-planner",
    name: "Budget Planner",
    group: "Planning",
    tagline: "Plan, track, adjust, review.",
    summary:
      "A monthly money system for students who want to see income, spending, savings and leaks without a complicated app.",
    price: "GH₵20",
    payhip: "https://payhip.com/b/PpdFD",
    featured: true,
    cover: "/products/budget-planner.jpg",
    demoVideo: null,
    description:
      "The Budget Planner is a practical budgeting tool for Ghanaian university students who want to take control of their money, cut spending that is not doing anything, save on purpose, and make the next money decision with the numbers in front of them. The month runs in four moves: plan, track, adjust, review.",
    audience: [
      "Students whose money disappears in small amounts",
      "Anyone supporting themselves, even partly, alongside lectures",
      "Students who want a monthly reset that is stricter than a notes app",
    ],
    features: [
      {
        title: "Monthly money snapshot",
        detail: "What is coming in this month, written down before it is allocated.",
      },
      {
        title: "A student budget",
        detail:
          "Food, transport, academics, data and airtime, giving, wants, savings, investments and an emergency cushion — the categories a campus month actually uses.",
      },
      {
        title: "Seven-day spending tracker",
        detail: "Catch the small daily amounts that never look serious on their own.",
      },
      {
        title: "Goals and a month-end review",
        detail: "A financial goal for the month, then an honest review of what the month did.",
      },
      {
        title: "Twelve-month overview",
        detail: "So one good week is not mistaken for a system.",
      },
      {
        title: "50 / 30 / 20 as a start, not a law",
        detail:
          "Needs, wants, and savings or investing are a starting frame. Adjust them to a student income. Do not force a salary rule onto an allowance.",
      },
    ],
    steps: [
      {
        title: "Snapshot",
        detail: "Write the money you actually have coming in.",
      },
      {
        title: "Plan",
        detail: "Give every cedi a category before the month spends it for you.",
      },
      {
        title: "Track and adjust",
        detail: "Use the seven-day tracker. Move money between categories when real life shows up.",
      },
      {
        title: "Review",
        detail: "At month end, record what happened and set the next snapshot.",
      },
    ],
    walkthrough: [
      {
        label: "Snapshot and budget",
        detail: "Income and the category plan.",
      },
      {
        label: "Spending tracker",
        detail: "The seven-day record.",
      },
      {
        label: "Review and year view",
        detail: "Month-end review and the twelve-month overview.",
      },
    ],
    digital:
      "Update the tracker on your phone the day you spend, not at the end of the month. The PDF is the product — there is no separate budgeting login.",
    printUse:
      "Print the monthly budget and the spending tracker if you want them on paper beside your cash. Reprint a fresh month rather than erasing last month’s evidence.",
  },
  {
    slug: "workbook",
    name: "Smart Cedi Workbook",
    group: "Practice",
    tagline: "Practice. Track. Build.",
    summary:
      "The action companion to the main book — space to write, calculate, reflect and leave with a plan you can date.",
    price: "GH₵25",
    payhip: "https://payhip.com/b/gxBuq",
    featured: false,
    cover: "/products/workbook.jpg",
    demoVideo: null,
    description:
      "Reading about money is one thing. Doing it is another. The Smart Cedi Workbook — 2026 Edition is the practical companion to the main Smart Cedi book. It is for Ghanaian university students who want financial knowledge to become habits, clearer decisions and a written plan. You write, calculate, reflect and track your own numbers. It ends in a 30-day, 90-day and one-year action plan.",
    audience: [
      "Students who have read advice and still have no written plan",
      "Readers of the 2026 Edition who want the exercises beside the ideas",
      "Anyone ready to look at their real numbers without performing for an audience",
    ],
    features: [
      {
        title: "Know your money",
        detail: "A clear look at where you actually stand.",
      },
      {
        title: "Earn and manage",
        detail: "Map income, name ideas for earning more, and find the biggest leaks.",
      },
      {
        title: "Budget and save",
        detail: "Build a realistic student budget and a savings challenge you can track.",
      },
      {
        title: "Protect and invest",
        detail: "An emergency cushion, digital-money safety, and a checklist before any investment decision.",
      },
      {
        title: "Avoid the traps",
        detail: "Name the spending triggers and money traps that already know your name.",
      },
      {
        title: "Plan past campus",
        detail: "A look at life after university, then a personal Smart Cedi blueprint with 30-day, 90-day and one-year actions.",
      },
    ],
    steps: [
      {
        title: "Work in order",
        detail: "The sections build. Do not skip to investing if you have not looked at leaks.",
      },
      {
        title: "Use your figures",
        detail: "Guessing to look organised defeats the workbook. Write the awkward number.",
      },
      {
        title: "Leave with dates",
        detail: "The last pages only count if the actions have a date and a first step.",
      },
    ],
    walkthrough: [
      {
        label: "Know and earn",
        detail: "The opening exercises on your current position and income.",
      },
      {
        label: "Budget, save, protect",
        detail: "The middle of the book, where the habits are built.",
      },
      {
        label: "Blueprint",
        detail: "The 30-day, 90-day and one-year plan.",
      },
    ],
    digital:
      "Type into the workbook on a tablet or laptop if you want a clean copy you can update. On a phone, work one exercise at a time and save as you go.",
    printUse:
      "This is the product most students will want on paper. Print it and write in it. The file is prepared so a printed page still reads as a workbook, not as a slideshow.",
  },
  {
    slug: "sales-tracker",
    name: "Sales Tracker",
    group: "Practice",
    tagline: "What you sold, what it cost, what is left.",
    summary:
      "A simple sales record for students who sell — food, thrift, services or digital work — and need the numbers in cedis.",
    price: "GH₵15",
    payhip: "https://payhip.com/b/yNfPY",
    featured: false,
    cover: "/products/sales-tracker.jpg",
    demoVideo: null,
    description:
      "A lot of students sell something: meals, thrift, braids, design, tutoring, data resale, campus retail. The money often lands in the same wallet as personal spending, so profit is a feeling. The Sales Tracker is a straightforward record of each sale, the cost of what you sold, and what remained. It is not a full accounting system and it is not a business-registration service. Checkout is on Payhip.",
    audience: [
      "Student sellers who mix business money with personal money",
      "Small campus businesses that do not need enterprise software",
      "Anyone who wants to know if the side hustle is actually paying them",
    ],
    features: [
      {
        title: "Sale by sale",
        detail: "What you sold, when, and for how much, in cedis.",
      },
      {
        title: "Cost of the sale",
        detail: "The ingredients, stock, data, transport or time-cost you are willing to record.",
      },
      {
        title: "What is left",
        detail: "A simple difference between money in and cost out, so ‘busy’ is not confused with ‘paid’.",
      },
      {
        title: "Separate from your personal budget",
        detail: "Use the Budget Planner for personal money. Use this for the selling.",
      },
    ],
    steps: [
      {
        title: "Record the sale the same day",
        detail: "If it waits until Sunday, it becomes a guess.",
      },
      {
        title: "Attach the cost",
        detail: "Write what that sale consumed. Ignore it and the profit will lie.",
      },
      {
        title: "Read the week",
        detail: "Look at what is left before you move the money into personal spending.",
      },
    ],
    walkthrough: [
      {
        label: "A single sale",
        detail: "The line you fill for one transaction.",
      },
      {
        label: "Costs",
        detail: "Where the cost of goods or delivery is written.",
      },
      {
        label: "The week’s result",
        detail: "The summary that shows what remained.",
      },
    ],
    digital:
      "Meant to be updated on a phone at the point of sale. Download the file from Payhip after payment.",
    printUse:
      "A printed weekly sheet will suit sellers who take cash and do not want to unlock a phone mid-sale.",
  },
];

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export function productsInGroup(group: ProductGroup): Product[] {
  return PRODUCTS.filter((product) => product.group === group);
}

export type PagePreview = { src: string; label: string };

/** Real pages rendered from the uploaded product PDFs. Not mock-ups. */
export const PAGE_PREVIEWS: Record<string, PagePreview[]> = {
  "smart-cedi-2026": [
    { src: "/previews/smart-cedi-2026/1.jpg", label: "Table of contents" },
    { src: "/previews/smart-cedi-2026/2.jpg", label: "Why a student budget" },
    { src: "/previews/smart-cedi-2026/3.jpg", label: "A student-friendly budget" },
    { src: "/previews/smart-cedi-2026/4.jpg", label: "Mobile money" },
    { src: "/previews/smart-cedi-2026/5.jpg", label: "Action plan" },
  ],
  workbook: [
    { src: "/previews/workbook/1.jpg", label: "How to use the workbook" },
    { src: "/previews/workbook/2.jpg", label: "Financial snapshot" },
    { src: "/previews/workbook/3.jpg", label: "Student budget" },
    { src: "/previews/workbook/4.jpg", label: "Campus hustle" },
    { src: "/previews/workbook/5.jpg", label: "30, 90 and one-year plan" },
  ],
  "budget-planner": [
    { src: "/previews/budget-planner/1.jpg", label: "How to use the planner" },
    { src: "/previews/budget-planner/2.jpg", label: "Monthly money snapshot" },
    { src: "/previews/budget-planner/3.jpg", label: "Monthly budget" },
    { src: "/previews/budget-planner/4.jpg", label: "Seven-day spending tracker" },
    { src: "/previews/budget-planner/5.jpg", label: "Month-end review" },
  ],
  "weekly-planner": [
    { src: "/previews/weekly-planner/1.jpg", label: "Weekly reset" },
    { src: "/previews/weekly-planner/2.jpg", label: "Academic focus" },
    { src: "/previews/weekly-planner/3.jpg", label: "Money plan" },
    { src: "/previews/weekly-planner/4.jpg", label: "A single day" },
    { src: "/previews/weekly-planner/5.jpg", label: "Weekly review" },
  ],
  "semester-tracker-cgpa": [
    { src: "/previews/semester-tracker-cgpa/1.jpg", label: "How to use the tracker" },
    { src: "/previews/semester-tracker-cgpa/2.jpg", label: "Course dashboard" },
    { src: "/previews/semester-tracker-cgpa/3.jpg", label: "Lecture timetable" },
    { src: "/previews/semester-tracker-cgpa/4.jpg", label: "GPA record" },
    { src: "/previews/semester-tracker-cgpa/5.jpg", label: "Mid-semester check-in" },
  ],
  "semester-tracker-cwa": [
    { src: "/previews/semester-tracker-cwa/1.jpg", label: "How to use the tracker" },
    { src: "/previews/semester-tracker-cwa/2.jpg", label: "Course dashboard" },
    { src: "/previews/semester-tracker-cwa/3.jpg", label: "Understanding CWA" },
    { src: "/previews/semester-tracker-cwa/4.jpg", label: "Semester CWA calculator" },
    { src: "/previews/semester-tracker-cwa/5.jpg", label: "Weekly plan" },
    { src: "/previews/semester-tracker-cwa/6.jpg", label: "Mid-semester review" },
  ],
  "daily-planner": [
    { src: "/previews/daily-planner/1.jpg", label: "How to use the tracker" },
    { src: "/previews/daily-planner/2.jpg", label: "Weekly timetable" },
    { src: "/previews/daily-planner/3.jpg", label: "Monday plan" },
    { src: "/previews/daily-planner/4.jpg", label: "Weekly to-do list" },
    { src: "/previews/daily-planner/5.jpg", label: "Weekly review" },
  ],
  "sales-tracker": [
    { src: "/previews/sales-tracker/1.jpg", label: "Why track sales" },
    { src: "/previews/sales-tracker/2.jpg", label: "Daily sales log" },
    { src: "/previews/sales-tracker/3.jpg", label: "Profit check" },
    { src: "/previews/sales-tracker/4.jpg", label: "Weekly sales dashboard" },
    { src: "/previews/sales-tracker/5.jpg", label: "Month-end review" },
  ],
};

export function previewsFor(slug: string): PagePreview[] {
  return PAGE_PREVIEWS[slug] ?? [];
}
