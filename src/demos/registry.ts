export type Demo = {
  slug: string;
  title: string;
  /** The category it is filed under. */
  sector: string;
  audience: string;
  pain: string;
  /** Short line on its tile in the catalogue. */
  banner: string;
  /** Business problems it solves, for the shortcuts under the search box. */
  needs: string[];
  /** Other words an owner might search for. */
  keywords: string;
  features: { title: string; text: string }[];
  steps: string[];
  change: { now: string; then: string }[];
  /** What the picture of the customer's side shows. */
  customerSees: string;
};

export const demos: Demo[] = [
  {
    slug: "quote-engine",
    title: "QuotePounce",
    sector: "Manufacturing",
    audience: "Workshops and fabricators",
    pain: "Turn a raw enquiry into a branded GST quotation in about two minutes.",
    banner: "GST quotations while the buyer is still on the phone",
    needs: ["Slow quotations"],
    keywords: "quote quotation estimate enquiry cnc machine shop fabrication hsn pdf invoice price leads",
    features: [
      { title: "Reads a pasted enquiry", text: "Paste a WhatsApp message and AI fills in the customer, items and quantities. Rates come from your saved parts, and anything unclear is marked for you to check." },
      { title: "Your regular parts, one tap away", text: "Saved parts fill in the description, HSN code, unit and rate." },
      { title: "GST worked out for you", text: "Choose same state or other state, and CGST, SGST or IGST is added correctly." },
      { title: "A quotation that looks like your firm", text: "Your name, GSTIN and terms on a clean A4 page, ready to save as a PDF." },
      { title: "Sent on WhatsApp", text: "The message is written with the items and total. You check it and press send." },
    ],
    steps: ["Paste the enquiry, or enter who is asking.", "Check the items, or tap the parts they want.", "Tap any line on the quotation to change it.", "Save it as a PDF or send it on WhatsApp."],
    change: [
      { now: "Rates are looked up in old bills and Excel files", then: "Regular parts are saved with their rates" },
      { now: "GST is worked out by hand each time", then: "GST and the total update as you type" },
      { now: "The quotation goes out in the evening", then: "It goes out during the call" },
    ],
    customerSees: "The quotation your buyer receives",
  },
  {
    slug: "order-desk",
    title: "DispatchShout",
    sector: "Manufacturing",
    audience: "Factories and wholesalers",
    pain: "Know where every order stands, and stop trucks leaving without their papers.",
    banner: "Every order and its dispatch papers on one board",
    needs: ["Missing papers", "Customers asking for updates"],
    keywords: "order dispatch e-way bill challan test certificate wholesale trader delivery status tracking transport logistics",
    features: [
      { title: "One board for all orders", text: "Each order sits under its stage, from confirmed to delivered. On a phone, the most urgent one is on top." },
      { title: "A paper check before dispatch", text: "The app lists what is missing before an order leaves, such as the e-way bill or test certificate." },
      { title: "A status page for the buyer", text: "Send a link and the buyer sees the progress and which papers are ready." },
      { title: "Fits making or trading", text: "Choose manufacturer or wholesaler in the menu to see the right stages and papers." },
    ],
    steps: ["Add the order and its due date.", "Move it along as work is done.", "Mark each paper as it is ready.", "Dispatch, and send the buyer an update."],
    change: [
      { now: "Order status lives in a register and people's heads", then: "Anyone can see it on the board" },
      { now: "A missing paper is found at the check post", then: "It is found before the truck is loaded" },
      { now: "Buyers phone to ask where the order is", then: "They open a link" },
    ],
    customerSees: "The status page your buyer opens",
  },
  {
    slug: "ca-doc-bot",
    title: "FilingNudge",
    sector: "CA and tax",
    audience: "CA firms and tax consultants",
    pain: "See which clients still owe GST papers, and get their purchase bills read and checked.",
    banner: "Know who hasn't sent their GST papers yet",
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
    steps: ["Open the filing month.", "See which clients still owe papers.", "Send each one a reminder with their upload link.", "Compare each bill with its photo, and approve it.", "Mark the return as filed."],
    change: [
      { now: "Staff call clients one by one before the 11th", then: "They send a ready message to each pending client" },
      { now: "Bills arrive across WhatsApp, email and paper", then: "They arrive on one page, sorted by type" },
      { now: "Someone keeps an Excel sheet of who has sent what", then: "The register updates when a client uploads" },
      { now: "Staff type every purchase bill into Excel", then: "They check what was read, then download the list" },
    ],
    customerSees: "The upload page your client opens",
  },
  {
    slug: "clinic-desk",
    title: "ClinicFullHouse",
    sector: "Clinics and salons",
    audience: "Clinics, dentists and salons",
    pain: "Run the day's queue, cut no-shows and collect advances by UPI.",
    banner: "A full appointment book with fewer no-shows",
    needs: ["Missed appointments", "Late payments"],
    keywords: "doctor dentist appointment booking patient queue reception salon parlour slot reminder upi advance",
    features: [
      { title: "See who is next", text: "Who is with the dentist, who is waiting and who comes later. One tap calls the next patient." },
      { title: "Patients book for themselves", text: "They choose the treatment, day and time. Taken slots can't be picked." },
      { title: "Advances by UPI", text: "Show a QR code at the desk or send the payment link." },
      { title: "Reminders the day before", text: "A WhatsApp message with the time and treatment, ready to send." },
    ],
    steps: ["The patient picks a time.", "They pay an advance by UPI.", "Reception sends a reminder.", "On the day, one tap calls the next patient."],
    change: [
      { now: "Bookings are taken by phone and written in a diary", then: "Patients book their own slot" },
      { now: "People forget, and the chair stays empty", then: "They get a reminder and have paid an advance" },
      { now: "Reception flips pages to find a free time", then: "Free slots are visible at once" },
    ],
    customerSees: "The booking page your patient uses",
  },
  {
    slug: "gym-desk",
    title: "MemberEncore",
    sector: "Gyms and fitness",
    audience: "Gyms and fitness studios",
    pain: "Collect fees on time, and let members book their own slots and trainers.",
    banner: "Fees collected on time, slots booked by members",
    needs: ["Late payments", "Chasing people every month"],
    keywords: "gym fitness yoga studio membership fee trainer slot renewal reminder upi",
    features: [
      { title: "Who owes what, today", text: "Members are listed by days left, with the plans that have run out on top." },
      { title: "Fee reminders in one tap", text: "The WhatsApp message has the plan, the date and the amount." },
      { title: "Slots you control", text: "Open or close an hour and set how many people can come." },
      { title: "Trainer profiles and booking", text: "Members see each trainer's speciality, fee and free hours." },
    ],
    steps: ["Add members and their plans.", "Check who is overdue.", "Send a reminder or collect by UPI.", "Members book their own hour and trainer."],
    change: [
      { now: "Fees are tracked in a notebook", then: "Overdue members are at the top of the list" },
      { now: "Asking for money is awkward", then: "A polite reminder is already written" },
      { now: "Everyone turns up at 7 PM", then: "Each hour has a limit" },
    ],
    customerSees: "The page your member books on",
  },
  {
    slug: "garage-desk",
    title: "RepairNudge",
    sector: "Garages",
    audience: "Car garages and service centres",
    pain: "Get repairs approved item by item on the customer's own phone, before work starts.",
    banner: "Repairs approved on the customer's phone",
    needs: ["Customers asking for updates", "Disputes over bills"],
    keywords: "garage car repair service workshop estimate approval job card vehicle mechanic bill dispute",
    features: [
      { title: "Damage recorded at check-in", text: "Mark scratches and dents on a drawing of the car, and add photos." },
      { title: "Approval item by item", text: "The customer opens a link and answers each repair: do it, or not now." },
      { title: "A bill with no surprises", text: "Only approved work is added, with GST shown separately." },
      { title: "Service reminders after six months", text: "The app lists which cars are due, with a message ready to send." },
    ],
    steps: ["Check in the car and mark any damage.", "List the repairs and prices.", "The customer approves on their phone.", "Do the work, collect by UPI and hand over."],
    change: [
      { now: "Approval is a phone call nobody can prove", then: "The customer's answer to each item is on record" },
      { now: "Old scratches turn into arguments", then: "Damage is marked when the car arrives" },
      { now: "Customers come back only when something breaks", then: "They are reminded when service is due" },
    ],
    customerSees: "The estimate your customer approves",
  },
  {
    slug: "fleet-pod",
    title: "ProofHonk",
    sector: "Transporters",
    audience: "Transporters and fleet owners",
    pain: "Get the signed slip from the driver's phone, and bill the freight the same day.",
    banner: "Signed slips from the driver's phone",
    needs: ["Late payments", "Missing papers"],
    keywords: "transport transporter truck lorry fleet logistics driver delivery proof pod lr freight bill challan",
    features: [
      { title: "One link for the driver", text: "There is no app to install and no login. The driver opens the link and takes a photo." },
      { title: "Freight sorted by what holds it up", text: "See how much is ready to bill, needs a call or still waits for proof." },
      { title: "Short or damaged goods stand out", text: "Those trips wait until you have settled them with the customer." },
      { title: "Made for a weak signal", text: "The proof stays on the driver's phone until it reaches the office." },
    ],
    steps: ["Add the trip and its freight.", "Send the driver a link.", "The driver photographs the signed slip.", "Bill the customer, or call if something is short."],
    change: [
      { now: "Slips come back days after the delivery", then: "The office sees the slip within seconds" },
      { now: "Bills wait because the proof is missing", then: "A complete delivery is ready to bill at once" },
      { now: "Shortages come up when payment is due", then: "They are recorded at the customer's door" },
    ],
    customerSees: "The page your driver opens",
  },
  {
    slug: "visit-rooster",
    title: "VisitRooster",
    sector: "Home services",
    audience: "Technicians, electricians, plumbers and makeup artists",
    pain: "Choose your trade, plan each day's visits, and get a wake-up call before work or money is forgotten.",
    banner: "One diary for everyone who works at the customer's home",
    needs: ["Missed appointments", "Late payments", "Chasing people every month"],
    keywords: "ac technician electrician plumber ro water purifier appliance washing machine fridge carpenter cctv lift pest control cleaning painter gardener makeup artist beautician bridal hairdresser henna mehndi photographer amc yearly contract service visit booking home",
    features: [
      { title: "The next visit on top", text: "See who is next, how soon, what to carry and the way there. One tap finishes the visit and asks for the money." },
      { title: "Made for your trade", text: "Choose from 16 trades in the menu. The services, prices, reminders and things to carry change to match." },
      { title: "Your free hours in view", text: "See today's visits with the gaps between them. Tap a gap to fill it. Two visits can't clash." },
      { title: "Wake-up calls", text: "Missed visits, services due again, unpaid advances and money left to collect sit in one list, each with a WhatsApp message ready." },
      { title: "Yearly plans in one go", text: "Set one price, and every visit of the year is booked. You are told before the plan ends." },
    ],
    steps: ["Choose your trade in the menu.", "Add a visit in a free hour.", "Finish the work, add any parts and collect by UPI.", "Follow the wake-up calls to book the next visit."],
    change: [
      { now: "Visits are kept in your head or a diary", then: "The day is laid out, with free hours marked" },
      { now: "Customers forget the next service, and so do you", then: "You are told a week before it is due" },
      { now: "Small balances are never collected", then: "They stay on your list until they are paid" },
    ],
    customerSees: "The page your customer books on",
  },
  {
    slug: "my-tuition-batches",
    title: "MyTuitionBatches",
    sector: "Coaching and tuition",
    audience: "Coaching centres and home tutors",
    pain: "Mark a whole batch in seconds, and see which students need you before they leave.",
    banner: "Spot the student who is about to leave",
    needs: ["Late payments", "Chasing people every month"],
    keywords: "coaching tuition tutor teacher class batch student attendance test marks progress report fee reminder parent dance music school academy",
    features: [
      { title: "Tap only who is absent", text: "Everyone is present until you tap a name. A message for each absent student's parent is ready when you save." },
      { title: "Students who need attention", text: "Missed classes, falling marks and late fees are put together, with the reason in plain words." },
      { title: "Fees without the awkward talk", text: "See who owes what, send a polite reminder and collect by UPI." },
      { title: "Progress parents can see", text: "Send a monthly note with attendance and test marks. Parents have nothing to install." },
    ],
    steps: ["Paste your list of students.", "Tap who is absent in each class.", "Enter test marks for the batch.", "Message the parents on the attention list."],
    change: [
      { now: "Attendance is called out and written in a register", then: "You tap two names and save" },
      { now: "You learn a student has left when the fee stops", then: "You see the warning signs weeks earlier" },
      { now: "Parents ask how their child is doing", then: "They get a note every month" },
    ],
    customerSees: "The progress page a parent opens",
  },
  {
    slug: "property-bingo",
    title: "PropertyBingo",
    sector: "Real estate",
    audience: "Small property brokers and agents",
    pain: "Paste a customer's message, and see which of your properties suit them and why.",
    banner: "Every need ticked, best match first",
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
    steps: ["Paste a customer's message.", "Check the needs and compare the best matches.", "Share a shortlist on WhatsApp.", "Plan the visit, close the deal and collect the brokerage."],
    change: [
      { now: "Needs are lost in a long chat", then: "They are saved and matched to every new property" },
      { now: "You send the same photos to everyone", then: "Each customer gets a short list that fits" },
      { now: "You visit, then learn the place is gone", then: "You are told to ask the owner every 14 days" },
    ],
    customerSees: "The shortlist your customer opens",
  },
  {
    slug: "dues-diplomat",
    title: "DuesDiplomat",
    sector: "Payments",
    audience: "Small manufacturers and service firms",
    pain: "See which late payment to follow up first, and what to say, without spoiling the relationship.",
    banner: "Late payments followed up, politely",
    needs: ["Late payments", "Chasing people every month"],
    keywords: "payment collection overdue bill invoice reminder credit outstanding receivable debtor msmed 45 days samadhaan interest udyam promise follow up supplier AI",
    features: [
      { title: "The most urgent bill first", text: "Broken promises come first, then the longest wait. Every bill says why it is on today's list." },
      { title: "Reads the buyer's reply", text: "Paste a WhatsApp reply in English, Hindi or Bengali. AI picks out a promise, a problem or a claim that it is paid. You check it before it is saved." },
      { title: "The next message, ready", text: "Gentle, clear or firm, in three languages. You can change the words before WhatsApp opens." },
      { title: "Promises are remembered", text: "A promise pauses the reminders. If the date passes without the money, the bill goes to the top." },
      { title: "The 45-day law worked out", text: "For registered micro and small firms, see the last day to pay and an estimate of the interest, to check with your CA." },
      { title: "A claim file on one page", text: "Dates, delivery proof, promises and payments, ready to print for your CA or lawyer." },
    ],
    steps: ["Add the bill and its delivery date.", "Open the first bill on today's list.", "Send the message on WhatsApp.", "Paste the reply, and check what was read."],
    change: [
      { now: "You remember who promised what", then: "Every promise is saved with its date" },
      { now: "Asking for money feels rude, so it waits", then: "A polite message is already written" },
      { now: "Papers are hunted for when a dispute starts", then: "The claim file is ready to print" },
    ],
    customerSees: "The claim file you can print",
  },
];

/** Set NEXT_PUBLIC_STANDALONE_DEMO to a demo's slug to show only that demo. */
export const standaloneDemo = demos.find((d) => d.slug === process.env.NEXT_PUBLIC_STANDALONE_DEMO);
