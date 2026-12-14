export type FaqItem = {
  q: string;
  a: string;
  topic: string;
};

export const FAQS: FaqItem[] = [
  {
    topic: "Digital products",
    q: "What am I actually buying?",
    a: "A Smart Cedi product is a digital file, delivered through Payhip. You are not buying a physical book in the post, and you are not subscribing to a software account. After payment you download the file and use it on your own device.",
  },
  {
    topic: "Downloading",
    q: "How do I download a product?",
    a: "Checkout happens on the product’s Payhip page. When payment succeeds, Payhip gives you the download. Keep that file somewhere you can find it — your phone’s files app, Google Drive, or a laptop folder. If a download link fails, email Smartcedishop@gmail.com with the Payhip receipt and the product name.",
  },
  {
    topic: "Digital use",
    q: "Can I use the products on my phone?",
    a: "Yes. The files are laid out for a phone, tablet or computer. Open the PDF, type into the fields where the file allows it, tick checkboxes, and save a copy with your answers. You do not need to print anything to start.",
  },
  {
    topic: "Printing",
    q: "Can I print them?",
    a: "Yes. The same file is print-ready. Print the pages you want at a campus print shop or at home. The layout is meant to stay readable on paper — it is not a screen-only design that falls apart when printed. Write on the printed pages the way you would a normal planner.",
  },
  {
    topic: "Payhip",
    q: "Why does Buy take me to Payhip?",
    a: "Payhip is the checkout for Smart Cedi. The button on this website opens the correct Payhip product page, where you pay and download. Smart Cedi does not take card details on this site.",
  },
  {
    topic: "Semester trackers",
    q: "What does a Semester Tracker cover?",
    a: "It is a semester-long academic planner: goals, courses, a timetable, weekly progress, a mid-semester reset, and a recovery plan if you fall behind. There are two editions because Ghanaian universities do not all report results the same way.",
  },
  {
    topic: "CGPA vs CWA",
    q: "Which semester tracker should I use — CGPA or CWA?",
    a: "Use the system your university prints on your results. CGPA (Cumulative Grade Point Average) is a grade-point score, common at universities such as the University of Ghana. CWA (Cumulative Weighted Average) is a percentage-style weighted score, used at institutions including KNUST. They are separate products, with separate Payhip pages. Do not buy the CGPA Edition if your school reports a CWA.",
  },
  {
    topic: "Student use",
    q: "Are these only for business students?",
    a: "No. They are for any Ghanaian university student who wants a clearer week, a clearer semester, or a clearer picture of their money. The Sales Tracker is the one built specifically for students who sell something on the side. Everyone else can start with the 2026 Edition, a planner, or the semester tracker that matches their results.",
  },
  {
    topic: "Student use",
    q: "Do I need every product?",
    a: "No. The 2026 Edition is the main book. The Workbook is the practice companion to that book. The planners and trackers are tools you can use with or without the book. Buy the one that matches the decision you are trying to make this semester.",
  },
  {
    topic: "Digital products",
    q: "Is the Student Hub included when I buy a product?",
    a: "No. The downloadable products and the Student Hub are separate. Buying a PDF does not create a Hub login.",
  },
];
