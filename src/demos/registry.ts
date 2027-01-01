/** The buttons on the main page. An app can serve several. */
export const INDUSTRIES = [
  "Clinics and dentists", "Gyms and fitness", "Restaurants and cafes", "CA and taxation", "Salons and beauty", "Home services", "Coaching and tuition",
  "Real estate", "Housing societies", "Manufacturing", "Wholesale and trading", "Garages", "Transport",
] as const;
export type Industry = (typeof INDUSTRIES)[number];
type Job = "Get paid" | "Take bookings" | "Handle papers" | "Answer customers";

export type Demo = {
  slug: string;
  title: string;
  /** Its own industry first. */
  industries: Industry[];
  audience: string;
  pain: string;
  /** Found by the search box, and used to pick related apps. */
  jobs: Job[];
  /** Business problems it solves, suggested by the search box. */
  needs: string[];
  /** Other words an owner might search for. */
  keywords: string;
  features: { title: string; text: string }[];
  /** Three steps. Their pictures are listed in scripts/screenshots.mjs. */
  steps: { title: string; text: string }[];
  change: { now: string; then: string }[];
  /** What the picture of the customer's side shows. */
  customerSees: string;
  /** What the AI does with what you give it. Left out when the app has none. */
  ai?: string;
  /** The app never opens WhatsApp. */
  noWhatsApp?: true;
  /** What a shared link keeps online. */
  saved?: string;
  /** What a real setup would still need. */
  real: string;
};

export const demos: Demo[] = [
  {
    slug: "quote-engine",
    title: "QuotePounce",
    industries: ["Manufacturing"],
    audience: "Workshops and fabricators",
    pain: "Turn a raw enquiry into a branded GST quotation in about two minutes.",
    jobs: ["Handle papers", "Answer customers"],
    needs: ["Slow quotations"],
    keywords: "quote quotation estimate enquiry cnc machine shop fabrication hsn pdf invoice price leads",
    features: [
      { title: "Reads a pasted enquiry", text: "Paste a WhatsApp message and AI fills in the customer, items and quantities. Rates come from your saved parts, and anything unclear is marked for you to check." },
      { title: "Your regular parts, one tap away", text: "Saved parts fill in the description, HSN code, unit and rate." },
      { title: "GST worked out for you", text: "Choose same state or other state, and CGST, SGST or IGST is added correctly." },
      { title: "A quotation that looks like your firm", text: "Your name, GSTIN and terms on a clean A4 page, ready to save as a PDF." },
      { title: "Sent on WhatsApp", text: "The message is written with the items and total. You check it and press send." },
    ],
    steps: [
      { title: "Paste the enquiry", text: "AI fills in the customer, items and quantities. You can also type them yourself." },
      { title: "Check the quotation", text: "Tap any line to change it. GST and the total update as you type." },
      { title: "Send it during the call", text: "Save it as a PDF, or open WhatsApp with the message ready." },
    ],
    change: [
      { now: "Rates are looked up in old bills and Excel files", then: "Regular parts are saved with their rates" },
      { now: "GST is worked out by hand each time", then: "GST and the total update as you type" },
      { now: "The quotation goes out in the evening", then: "It goes out during the call" },
    ],
    customerSees: "The quotation your buyer receives",
    ai: "The message you paste goes to Cloudflare's AI to be read. It can make mistakes, so you check every item before it is used.",
    real: "One saved list of customers, parts and rates, so everyone in your firm quotes the same price.",
  },
  {
    slug: "order-desk",
    title: "DispatchShout",
    industries: ["Manufacturing", "Wholesale and trading"],
    audience: "Factories and wholesalers",
    pain: "Know where every order stands, and stop trucks leaving without their papers.",
    jobs: ["Handle papers", "Answer customers"],
    needs: ["Missing papers", "Customers asking for updates"],
    keywords: "order dispatch e-way bill challan test certificate wholesale trader delivery status tracking transport logistics",
    features: [
      { title: "One board for all orders", text: "Each order sits under its stage, from confirmed to delivered. On a phone, the most urgent one is on top." },
      { title: "A paper check before dispatch", text: "The app lists what is missing before an order leaves, such as the e-way bill or test certificate." },
      { title: "A status page for the buyer", text: "Send a link and the buyer sees the progress and which papers are ready." },
      { title: "Fits making or trading", text: "Choose manufacturer or wholesaler in the menu to see the right stages and papers." },
    ],
    steps: [
      { title: "Add the order", text: "Enter the buyer, the item, the quantity and the due date." },
      { title: "Mark each paper as it is ready", text: "The order shows what is still needed before it can leave." },
      { title: "Prepare papers together", text: "See every invoice, challan and report still to be made, for all orders." },
    ],
    change: [
      { now: "Order status lives in a register and people's heads", then: "Anyone can see it on the board" },
      { now: "A missing paper is found at the check post", then: "It is found before the truck is loaded" },
      { now: "Buyers phone to ask where the order is", then: "They open a link" },
    ],
    customerSees: "The status page your buyer opens",
    real: "Sign-in for staff, and shared records so the office, the factory and the buyer see the same board on their own devices.",
  },
  {
    slug: "ca-doc-bot",
    title: "FilingNudge",
    industries: ["CA and taxation"],
    audience: "CA firms and tax consultants",
    pain: "See which clients still owe GST papers, and get their purchase bills read and checked.",
    jobs: ["Handle papers"],
    needs: ["Missing papers", "Chasing people every month", "Typing in bills"],
    keywords: "chartered accountant gst gstr return filing itr documents bills invoice scan photo ai data entry reminder client tax compliance",
    features: [
      { title: "Every client's status at a glance", text: "Each client is one row, with every paper ticked or not. Search, or open what is ready to file." },
      { title: "Reminders that name the papers", text: "Each WhatsApp message lists exactly what that client still has to send." },
      { title: "An upload page without a login", text: "Clients take a photo of the bill or choose a PDF from their phone. If a photo isn't clear, they are told straight away." },
      { title: "Purchase bills read by AI", text: "The seller, GSTIN, date and amounts are filled in from the photo. Your staff compare them and approve." },
      { title: "Mistakes marked", text: "Wrong GSTINs, totals that don't add up, repeats and bills made out to someone else are pointed out." },
      { title: "The next due date in view", text: "The days left to the next GST date are always at the top." },
    ],
    steps: [
      { title: "Remind the client", text: "The message names exactly what is missing." },
      { title: "They send photos", text: "The client opens a link and takes a photo. There is no login or app." },
      { title: "You compare and approve", text: "The details are filled in from the photo, and doubtful ones are marked." },
    ],
    change: [
      { now: "Staff call clients one by one before the 11th", then: "They send a ready message to each pending client" },
      { now: "Bills arrive across WhatsApp, email and paper", then: "They arrive on one page, sorted by type" },
      { now: "Someone keeps an Excel sheet of who has sent what", then: "The register updates when a client uploads" },
      { now: "Staff type every purchase bill into Excel", then: "They check what was read, then download the list" },
    ],
    customerSees: "The upload page your client opens",
    ai: "A photo of a purchase bill goes to Cloudflare's AI to be read. It can misread a figure, and handwriting is harder for it, so your staff approve each bill.",
    real: "Private links for each client, and safe storage for their papers.",
  },
  {
    slug: "clinic-desk",
    title: "ClinicFullHouse",
    industries: ["Clinics and dentists", "Salons and beauty"],
    audience: "Clinics, dentists and salons",
    pain: "Run the day's queue, cut no-shows and collect advances by UPI.",
    jobs: ["Take bookings", "Get paid"],
    needs: ["Missed appointments", "Late payments"],
    keywords: "doctor dentist appointment booking patient queue reception salon parlour slot reminder upi advance",
    features: [
      { title: "See who is next", text: "Who is with the dentist, who is waiting and who comes later. One tap calls the next patient." },
      { title: "Patients book for themselves", text: "They choose the treatment, day and time. Taken slots can't be picked." },
      { title: "Advances by UPI", text: "Show a QR code at the desk or send the payment link." },
      { title: "Reminders the day before", text: "A WhatsApp message with the time and treatment, ready to send." },
    ],
    steps: [
      { title: "Fill a free time", text: "See at once which times are free when someone phones." },
      { title: "Remind tomorrow's patients", text: "Each message has the time and the treatment, ready to send." },
      { title: "Call the next patient", text: "One tap finishes this visit and calls whoever is waiting." },
    ],
    change: [
      { now: "Bookings are taken by phone and written in a diary", then: "Patients book their own slot" },
      { now: "People forget, and the chair stays empty", then: "They get a reminder and have paid an advance" },
      { now: "Reception flips pages to find a free time", then: "Free slots are visible at once" },
    ],
    customerSees: "The booking page your patient uses",
    real: "A shared diary, so patients can book from their own phones, and secure storage for their details.",
  },
  {
    slug: "gym-desk",
    title: "MemberEncore",
    industries: ["Gyms and fitness"],
    audience: "Gyms and fitness studios",
    pain: "Collect fees on time, and let members book their own slots and trainers.",
    jobs: ["Get paid", "Take bookings"],
    needs: ["Late payments", "Chasing people every month"],
    keywords: "gym fitness yoga studio membership fee trainer slot renewal reminder upi",
    features: [
      { title: "Who owes what, today", text: "Members are listed by days left, with the plans that have run out on top." },
      { title: "Fee reminders in one tap", text: "The WhatsApp message has the plan, the date and the amount." },
      { title: "Slots you control", text: "Open or close an hour and set how many people can come." },
      { title: "Trainer profiles and booking", text: "Members see each trainer's speciality, fee and free hours." },
    ],
    steps: [
      { title: "See whose plan has run out", text: "Members are listed by days left, and the reminder is already written." },
      { title: "Collect and keep a record", text: "Show a UPI code, then mark the fee as paid." },
      { title: "Set a limit for each hour", text: "Open or close a slot, and choose how many people can come." },
    ],
    change: [
      { now: "Fees are tracked in a notebook", then: "Overdue members are at the top of the list" },
      { now: "Asking for money is awkward", then: "A polite reminder is already written" },
      { now: "Everyone turns up at 7 PM", then: "Each hour has a limit" },
    ],
    customerSees: "The page your member books on",
    real: "Shared records, so members can book from their own phones, and your own UPI ID.",
  },
  {
    slug: "garage-desk",
    title: "RepairNudge",
    industries: ["Garages"],
    audience: "Car garages and service centres",
    pain: "Get repairs approved item by item on the customer's own phone, before work starts.",
    jobs: ["Answer customers", "Get paid"],
    needs: ["Customers asking for updates", "Disputes over bills"],
    keywords: "garage car repair service workshop estimate approval job card vehicle mechanic bill dispute",
    features: [
      { title: "Damage recorded at check-in", text: "Mark scratches and dents on a drawing of the car, and add photos." },
      { title: "Approval item by item", text: "The customer opens a link and answers each repair: do it, or not now." },
      { title: "A bill with no surprises", text: "Only approved work is added, with GST shown separately." },
      { title: "Service reminders after six months", text: "The app lists which cars are due, with a message ready to send." },
    ],
    steps: [
      { title: "Mark the damage at check-in", text: "Scratches and dents go on a drawing of the car, with photos." },
      { title: "Send the estimate", text: "The customer answers each repair on their phone: do it, or not now." },
      { title: "Bill only what was approved", text: "The total has only the approved work, with GST shown separately." },
    ],
    change: [
      { now: "Approval is a phone call nobody can prove", then: "The customer's answer to each item is on record" },
      { now: "Old scratches turn into arguments", then: "Damage is marked when the car arrives" },
      { now: "Customers come back only when something breaks", then: "They are reminded when service is due" },
    ],
    customerSees: "The estimate your customer approves",
    saved: "An estimate you share is kept online for 14 days, so it opens on another phone.",
    real: "Sign-in for staff, and your own list of repairs and prices.",
  },
  {
    slug: "fleet-pod",
    title: "ProofHonk",
    industries: ["Transport"],
    audience: "Transporters and fleet owners",
    pain: "Get the signed slip from the driver's phone, and bill the freight the same day.",
    jobs: ["Handle papers", "Get paid"],
    needs: ["Late payments", "Missing papers"],
    keywords: "transport transporter truck lorry fleet logistics driver delivery proof pod lr freight bill challan",
    features: [
      { title: "One link for the driver", text: "There is no app to install and no login. The driver opens the link and takes a photo." },
      { title: "Freight sorted by what holds it up", text: "See how much is ready to bill, needs a call or still waits for proof." },
      { title: "Short or damaged goods stand out", text: "Those trips wait until you have settled them with the customer." },
      { title: "Made for a weak signal", text: "The proof stays on the driver's phone until it reaches the office." },
    ],
    steps: [
      { title: "Send the driver a link", text: "The driver has no app to install and no login." },
      { title: "The driver records the delivery", text: "A photo of the slip, the number of packages and a signature." },
      { title: "Bill it, or call the customer", text: "A complete delivery is ready to bill. If something is short, you are told to call first." },
    ],
    change: [
      { now: "Slips come back days after the delivery", then: "The office sees the slip within seconds" },
      { now: "Bills wait because the proof is missing", then: "A complete delivery is ready to bill at once" },
      { now: "Shortages come up when payment is due", then: "They are recorded at the customer's door" },
    ],
    customerSees: "The page your driver opens",
    saved: "A trip you share is kept online for about 24 hours, with the photo and the signature.",
    real: "Sign-in for the office, and storage that keeps each slip for as long as you need it.",
  },
  {
    slug: "visit-rooster",
    title: "VisitRooster",
    industries: ["Home services", "Salons and beauty"],
    audience: "Technicians, electricians, plumbers and makeup artists",
    pain: "Choose your trade, plan each day's visits, and get a wake-up call before work or money is forgotten.",
    jobs: ["Take bookings", "Get paid"],
    needs: ["Missed appointments", "Late payments", "Chasing people every month"],
    keywords: "ac technician electrician plumber ro water purifier appliance washing machine fridge carpenter cctv lift pest control cleaning painter gardener makeup artist beautician bridal hairdresser henna mehndi photographer amc yearly contract service visit booking home",
    features: [
      { title: "The next visit on top", text: "See who is next, how soon, what to carry and the way there. One tap finishes the visit and asks for the money." },
      { title: "Made for your trade", text: "Choose from 16 trades in the menu. The services, prices, reminders and things to carry change to match." },
      { title: "Your free hours in view", text: "See today's visits with the gaps between them. Tap a gap to fill it. Two visits can't clash." },
      { title: "Wake-up calls", text: "Missed visits, services due again, unpaid advances and money left to collect sit in one list, each with a WhatsApp message ready." },
      { title: "Yearly plans in one go", text: "Set one price, and every visit of the year is booked. You are told before the plan ends." },
    ],
    steps: [
      { title: "Choose your trade", text: "Services, prices, reminders and things to carry change to match." },
      { title: "Finish the visit", text: "See what to carry, add any parts and collect the money." },
      { title: "Follow the wake-up calls", text: "Missed visits, services due and unpaid balances are on one list." },
    ],
    change: [
      { now: "Visits are kept in your head or a diary", then: "The day is laid out, with free hours marked" },
      { now: "Customers forget the next service, and so do you", then: "You are told a week before it is due" },
      { now: "Small balances are never collected", then: "They stay on your list until they are paid" },
    ],
    customerSees: "The page your customer books on",
    real: "A shared diary, so customers can book from their own phones.",
  },
  {
    slug: "my-tuition-batches",
    title: "MyTuitionBatches",
    industries: ["Coaching and tuition"],
    audience: "Coaching centres and home tutors",
    pain: "Mark a whole batch in seconds, and see which students need you before they leave.",
    jobs: ["Get paid"],
    needs: ["Late payments", "Chasing people every month"],
    keywords: "coaching tuition tutor teacher class batch student attendance test marks progress report fee reminder parent dance music school academy",
    features: [
      { title: "Tap only who is absent", text: "Everyone is present until you tap a name. A message for each absent student's parent is ready when you save." },
      { title: "Students who need attention", text: "Missed classes, falling marks and late fees are put together, with the reason in plain words." },
      { title: "Fees without the awkward talk", text: "See who owes what, send a polite reminder and collect by UPI." },
      { title: "Progress parents can see", text: "Send a monthly note with attendance and test marks. Parents have nothing to install." },
    ],
    steps: [
      { title: "Tap only who is absent", text: "Everyone is present until you tap a name." },
      { title: "Enter the test marks", text: "Type the whole batch's marks on one page." },
      { title: "Speak to the right parents", text: "Missed classes, falling marks and late fees are listed with the reason." },
    ],
    change: [
      { now: "Attendance is called out and written in a register", then: "You tap two names and save" },
      { now: "You learn a student has left when the fee stops", then: "You see the warning signs weeks earlier" },
      { now: "Parents ask how their child is doing", then: "They get a note every month" },
    ],
    customerSees: "The progress page a parent opens",
    real: "Sign-in for teachers, and parents' consent before children's details are kept online.",
  },
  {
    slug: "property-bingo",
    title: "PropertyBingo",
    industries: ["Real estate"],
    audience: "Small property brokers and agents",
    pain: "Paste a customer's message, and see which of your properties suit them and why.",
    jobs: ["Answer customers"],
    needs: ["Customers asking for updates", "Late payments"],
    keywords: "real estate property broker agent dealer flat house rent sale buy bhk plot office shop brokerage commission site visit listing AI",
    features: [
      { title: "From message to matches", text: "AI reads the budget, area, size and must-haves from a pasted message. You check them, then see the matches." },
      { title: "A reason for every match", text: "Each need gets a tick or a cross, so you can explain why one place comes before another." },
      { title: "Answers from their phone", text: "Send up to three places. The customer sees one at a time and taps what they like or why not, and you see it at once." },
      { title: "Your owners stay yours", text: "Customers see the area and the photos, never the owner's name, number or exact address." },
      { title: "Works the other way too", text: "Add a property and see which saved customers it suits." },
      { title: "Nothing slips", text: "Visits, brokerage due and properties to confirm again are on one list for the day." },
    ],
    steps: [
      { title: "Paste the customer's message", text: "AI reads the budget, area, size and must-haves. You check them first." },
      { title: "Compare the best matches", text: "Each need gets a tick or a cross, so the reason is clear." },
      { title: "Plan the visit", text: "Note what the customer said, and the next step follows from it." },
    ],
    change: [
      { now: "Needs are lost in a long chat", then: "They are saved and matched to every new property" },
      { now: "You send the same photos to everyone", then: "Each customer gets a short list that fits" },
      { now: "You visit, then learn the place is gone", then: "You are told to ask the owner every 14 days" },
    ],
    customerSees: "The shortlist your customer opens",
    ai: "The message you paste goes to Cloudflare's AI to be read. It can make mistakes, so you check the needs before they are saved. The pictures of homes were also made with AI.",
    saved: "A shortlist you share is kept online for about 24 hours, without the owners' details.",
    real: "Sign-in for your staff, and your own photos of each property.",
  },
  {
    slug: "dues-diplomat",
    title: "DuesDiplomat",
    industries: ["Manufacturing", "Wholesale and trading"],
    audience: "Small manufacturers and service firms",
    pain: "See which late payment to follow up first, and what to say, without spoiling the relationship.",
    jobs: ["Get paid"],
    needs: ["Late payments", "Chasing people every month"],
    keywords: "customers pay late payment collection overdue bill invoice reminder credit outstanding receivable debtor msmed 45 days samadhaan interest udyam promise follow up supplier AI",
    features: [
      { title: "The most urgent bill first", text: "Broken promises come first, then the longest wait. Every bill says why it is on today's list." },
      { title: "Reads the buyer's reply", text: "Paste a WhatsApp reply in English, Hindi or Bengali. AI picks out a promise, a problem or a claim that it is paid. You check it before it is saved." },
      { title: "The next message, ready", text: "Gentle, clear or firm, in three languages. You can change the words before WhatsApp opens." },
      { title: "Promises are remembered", text: "A promise pauses the reminders. If the date passes without the money, the bill goes to the top." },
      { title: "The 45-day law worked out", text: "For registered micro and small firms, see the last day to pay and an estimate of the interest, to check with your CA." },
      { title: "A claim file on one page", text: "Dates, delivery proof, promises and payments, ready to print for your CA or lawyer." },
    ],
    steps: [
      { title: "Start with the most urgent bill", text: "Broken promises come first, then the longest wait." },
      { title: "Paste what the buyer replied", text: "AI picks out a promise, a problem or a payment. You check it before it is saved." },
      { title: "Send the next message", text: "Gentle, clear or firm, in English, Hindi or Bengali." },
    ],
    change: [
      { now: "You remember who promised what", then: "Every promise is saved with its date" },
      { now: "Asking for money feels rude, so it waits", then: "A polite message is already written" },
      { now: "Papers are hunted for when a dispute starts", then: "The claim file is ready to print" },
    ],
    customerSees: "The claim file you can print",
    ai: "The reply you paste goes to Cloudflare's AI to be read. It can misunderstand, so you confirm what it read.",
    real: "Your own bills, brought in from your accounting software. Your CA should also check the legal dates and the interest.",
  },
  {
    slug: "bistro-beep",
    title: "BistroBeep",
    industries: ["Restaurants and cafes"],
    audience: "Cafes and small restaurants",
    pain: "Take orders by table, show them to the kitchen in turn, and have the bill ready.",
    jobs: ["Answer customers", "Get paid"],
    needs: ["Missed orders", "Billing mistakes"],
    keywords: "cafe restaurant dhaba food menu table order waiter kitchen kot qr scan bill gst service charge hotel canteen bakery tea",
    features: [
      { title: "Order by scanning the table", text: "Each table has its own QR code. Customers see the menu, their order and their bill, and nothing else." },
      { title: "Nothing is cooked until you accept", text: "A scanned order waits for your staff, so a prank never reaches the kitchen. A waiter can take the order too." },
      { title: "The kitchen sees what came first", text: "Large letters, oldest order on top, and one button when the food is ready." },
      { title: "A bill that adds itself up", text: "GST is a setting. The service charge stays off unless the customer agrees to it." },
    ],
    steps: [
      { title: "An order comes in from a table", text: "The customer scans the table's code, or a waiter takes the order. You accept it." },
      { title: "The kitchen cooks in turn", text: "The oldest order is on top, with any note from the customer." },
      { title: "Take the payment", text: "Show the UPI code or take cash. Mark it as paid, and the table is free." },
    ],
    change: [
      { now: "Orders are shouted or written on slips", then: "Each order has its table, its time and its notes" },
      { now: "The kitchen guesses what came first", then: "The oldest order is always on top" },
      { now: "The bill is added up by hand", then: "It is ready, with GST if you charge it" },
    ],
    customerSees: "The menu your customer opens",
    noWhatsApp: true,
    saved: "If you turn on ordering by phone, the menu and orders are kept online for about 24 hours. No name or phone number is asked for.",
    real: "Sign-in for your staff, a kitchen screen on its own device, and a printer if you need one. Your CA should confirm the GST setting. The app can't check your bank, so staff confirm each payment.",
  },
  {
    slug: "lobby-hello",
    title: "LobbyHello",
    industries: ["Housing societies"],
    audience: "Housing associations and complexes",
    pain: "Book the hall or court without clashes, and keep notices, flats and approvals in one place.",
    jobs: ["Take bookings", "Answer customers"],
    needs: ["Double bookings", "Lost notices"],
    keywords: "housing society apartment complex flat tower block resident association rwa hall badminton table tennis terrace lounge booking notice event calendar security guard gate visitor community",
    features: [
      { title: "One slot, one family", text: "If two people press at the same moment, only one gets the slot. The other is asked to pick another time." },
      { title: "Payments checked before approval", text: "A paid slot is held while management checks the money. If it hasn't come, the slot is free again." },
      { title: "Every flat in view", text: "Towers are drawn with a window for each flat: approved, waiting or empty." },
      { title: "Names stay private", text: "The calendar says the hall is booked, never by whom. Neighbours are listed only if they choose to be." },
      { title: "Security finds the flat", text: "The guard types a flat number or a name and gets the people to call." },
    ],
    steps: [
      { title: "A resident picks a free time", text: "Booked and held times are marked. They pay by UPI if there is a charge." },
      { title: "Management approves", text: "Payments, new residents and family members wait in one list." },
      { title: "It shows on the calendar", text: "Everyone sees bookings, events and notices together." },
    ],
    change: [
      { now: "Two families are promised the same evening", then: "A slot can be booked only once" },
      { now: "Notices get lost in the group chat", then: "They stay on top of the calendar" },
      { now: "New residents are written in a register", then: "Management approves each name and flat" },
    ],
    customerSees: "The booking page a resident opens",
    noWhatsApp: true,
    saved: "If you share the residents' link, the calendar, notices and requests are kept online for about 24 hours, with the name and flat each person types. Only management's screen shows those.",
    real: "Sign-in for each person, so that everyone sees only their own screens, and real phone numbers kept safely. The app can't check your bank, so management confirms each payment.",
  },
];

/** Set NEXT_PUBLIC_STANDALONE_DEMO to a demo's slug to show only that demo. */
export const standaloneDemo = demos.find((d) => d.slug === process.env.NEXT_PUBLIC_STANDALONE_DEMO);
