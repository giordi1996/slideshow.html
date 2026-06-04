/*
 * Taverna Catering — data schema
 * ------------------------------
 * Three distinct groups, mirroring how the deal is laid out in HubSpot:
 *
 *   aboutSections  -> the standard "About this deal" header (summary, client, payment)
 *   sheetSections  -> the FUNCTION SHEET — the operational control point you work from
 *   extraSections  -> other operational fields, kept collapsible so they don't clutter
 *
 * Every `key` matches a real HubSpot Deal property internal name.
 * Field types: text, textarea, number, money, date, url, link, tel, email,
 *              select (single), multiselect (semicolon-separated in HubSpot).
 */
window.TAVERNA_SCHEMA = {
  // All properties fetched for a single deal.
  dealProperties: [
    // about / summary
    "dealname", "dealstage", "pipeline", "amount", "deal_currency_code",
    "reference_id", "hubspot_owner_id", "occassion", "service_type", "event_name",
    // about / client
    "first_name", "last_name", "company", "email", "phone_number",
    // about / payment
    "deposit_amount", "remaining_balance", "full_payment_date", "payment_method",
    // function sheet
    "event_date", "guests", "timings", "dress_code", "menu", "dietaryallergies",
    "extras", "final_event_address", "staff", "contact_for_the_day",
    "set_up_and_other_notes", "our_notes", "quote", "function_sheet_link", "typeform_link",
    // extras
    "service_hours", "event_address", "event_address_line_2", "event_citytown",
    "event_post_code", "venue_setup", "drinks", "kitchen", "crockery_cutlery",
    "glasses", "mobile_bar_setup", "canapes_waiters", "notes",
  ],

  // Enumeration options mirrored from HubSpot.
  options: {
    dealstage: [
      { value: "appointmentscheduled", label: "Enquiry Received" },
      { value: "qualifiedtobuy", label: "Qualification" },
      { value: "presentationscheduled", label: "Quote Sent" },
      { value: "contractsent", label: "Confirmed Pending Payment" },
      { value: "4188447974", label: "Deposit Paid" },
      { value: "4188447975", label: "Fully Paid" },
      { value: "closedwon", label: "Closed Won" },
      { value: "closedlost", label: "Closed Lost" },
      { value: "4188447976", label: "Closed with Issues" },
      { value: "5350204619", label: "Closed Unavailable" },
    ],
    service_type: [
      "Festive Carvery Style Roast", "Gourmet Canapés Reception", "Sit Down",
      "Buffet", "Street Food Catering", "BBQ", "Mobile Bar",
      "Drop Off Catering", "Breakfast", "Afternoon Tea",
    ].map((v) => ({ value: v, label: v })),
    occassion: ["Corporate Event", "Wedding", "Private Event", "Other"].map((v) => ({ value: v, label: v })),
    drinks: ["Beer", "Wine", "Cocktail", "Prosecco / Champagne", "Soft Drink"].map((v) => ({ value: v, label: v })),
    payment_method: [
      { value: "standard", label: "Standard" },
      { value: "flexible", label: "Flexible" },
    ],
  },

  // ---- "About this deal" (standard header) ----
  aboutSections: [
    {
      id: "summary", title: "About this deal", icon: "📋",
      fields: [
        { key: "dealname", label: "Deal name", type: "text" },
        { key: "dealstage", label: "Stage", type: "select", optionsKey: "dealstage" },
        { key: "amount", label: "Amount", type: "money" },
        { key: "occassion", label: "Occasion", type: "select", optionsKey: "occassion" },
        { key: "service_type", label: "Service type", type: "select", optionsKey: "service_type" },
        { key: "reference_id", label: "Reference ID", type: "text" },
      ],
    },
    {
      id: "client", title: "Client", icon: "👤",
      fields: [
        { key: "first_name", label: "First name", type: "text" },
        { key: "last_name", label: "Last name", type: "text" },
        { key: "company", label: "Company", type: "text" },
        { key: "email", label: "Email", type: "email" },
        { key: "phone_number", label: "Phone", type: "tel" },
      ],
    },
    {
      id: "payment", title: "Payment", icon: "💷",
      fields: [
        { key: "deposit_amount", label: "Deposit", type: "money" },
        { key: "remaining_balance", label: "Remaining balance", type: "money" },
        { key: "full_payment_date", label: "Full payment date", type: "date" },
        { key: "payment_method", label: "Payment method", type: "select", optionsKey: "payment_method" },
      ],
    },
  ],

  // ---- FUNCTION SHEET (operational control point) ----
  sheetSections: [
    {
      id: "fs_event", title: "Event", icon: "🎉",
      fields: [
        { key: "event_date", label: "Event date", type: "date" },
        { key: "guests", label: "Guests", type: "number" },
        { key: "timings", label: "Timings", type: "textarea" },
        { key: "dress_code", label: "Dress code", type: "text" },
        { key: "final_event_address", label: "Final event address", type: "textarea" },
      ],
    },
    {
      id: "fs_food", title: "Food", icon: "🍽️",
      fields: [
        { key: "menu", label: "Menu", type: "textarea" },
        { key: "dietaryallergies", label: "Dietary / Allergies", type: "textarea" },
        { key: "extras", label: "Extras", type: "textarea" },
      ],
    },
    {
      id: "fs_staff", title: "Staff & Day-of", icon: "🧑‍🍳",
      fields: [
        { key: "staff", label: "Staff", type: "text" },
        { key: "contact_for_the_day", label: "Contact for the day", type: "text" },
      ],
    },
    {
      id: "fs_notes", title: "Notes", icon: "🗒️",
      fields: [
        { key: "set_up_and_other_notes", label: "Set up & other notes", type: "textarea" },
        { key: "our_notes", label: "Our notes", type: "textarea" },
      ],
    },
    {
      id: "fs_links", title: "Documents", icon: "🔗",
      fields: [
        { key: "quote", label: "Quote", type: "link" },
        { key: "function_sheet_link", label: "Function sheet link", type: "url" },
        { key: "typeform_link", label: "Typeform link", type: "url" },
      ],
    },
  ],

  // ---- Other operational fields (collapsible) ----
  extraSections: [
    {
      id: "ex_logistics", title: "More event details", icon: "📍",
      fields: [
        { key: "event_name", label: "Event name", type: "text" },
        { key: "service_hours", label: "Service hours", type: "text" },
        { key: "event_address", label: "Address", type: "text" },
        { key: "event_address_line_2", label: "Address line 2", type: "text" },
        { key: "event_citytown", label: "City / Town", type: "text" },
        { key: "event_post_code", label: "Postcode", type: "text" },
        { key: "venue_setup", label: "Venue setup", type: "textarea" },
      ],
    },
    {
      id: "ex_setup", title: "Drinks, equipment & setup", icon: "🧰",
      fields: [
        { key: "drinks", label: "Drinks", type: "multiselect", optionsKey: "drinks" },
        { key: "kitchen", label: "Kitchen", type: "text" },
        { key: "crockery_cutlery", label: "Crockery / Cutlery", type: "text" },
        { key: "glasses", label: "Glasses", type: "text" },
        { key: "mobile_bar_setup", label: "Mobile bar setup", type: "text" },
        { key: "canapes_waiters", label: "Canapés waiters", type: "text" },
        { key: "notes", label: "Notes", type: "textarea" },
      ],
    },
  ],
};

// ---- Demo data (used when BACKEND_URL is empty) ----
window.TAVERNA_DEMO_DEALS = [
  {
    id: "demo-1",
    properties: {
      dealname: "Smith Wedding — Barn at Cliveden", dealstage: "contractsent", pipeline: "default",
      amount: "8400", deal_currency_code: "GBP", reference_id: "TAV-1042",
      occassion: "Wedding", service_type: "Sit Down", event_name: "Smith Wedding",
      first_name: "Emily", last_name: "Smith", company: "",
      email: "emily.smith@example.com", phone_number: "07700 900123",
      deposit_amount: "2520", remaining_balance: "5880",
      full_payment_date: "2026-07-04", payment_method: "standard",
      event_date: "2026-07-18", guests: "120",
      timings: "Arrival drinks 13:00\nWedding breakfast 15:00\nEvening food 20:30",
      dress_code: "Black tie",
      final_event_address: "The Barn, Cliveden Estate, Taplow, SL6 0JF",
      menu: "Starter: Heritage tomato & burrata\nMain: Herb-crusted lamb rump\nDessert: Lemon posset",
      dietaryallergies: "2x vegan, 1x nut allergy, 3x gluten free",
      extras: "Cheese table, late-night bacon rolls",
      staff: "8 waiting, 2 chefs", contact_for_the_day: "Jane (bridesmaid) 07700 900111",
      set_up_and_other_notes: "Access from 08:00. Generator required.",
      our_notes: "Upsell evening pizza oven.", quote: "", function_sheet_link: "", typeform_link: "",
      service_hours: "12:00 – 23:00", event_address: "Cliveden Road",
      event_citytown: "Taplow", event_post_code: "SL6 0JF",
      venue_setup: "Long banquet tables, top table of 10",
      drinks: "Wine;Prosecco / Champagne;Soft Drink", kitchen: "Marquee field kitchen",
      crockery_cutlery: "White bone china, gold cutlery", glasses: "Crystal wine + flutes",
      mobile_bar_setup: "6m bar, 2 staff", canapes_waiters: "4 during reception",
      notes: "Confetti only biodegradable.",
    },
  },
  {
    id: "demo-2",
    properties: {
      dealname: "Meridian Q3 Townhall", dealstage: "presentationscheduled", pipeline: "default",
      amount: "3150", deal_currency_code: "GBP", reference_id: "TAV-1043",
      occassion: "Corporate Event", service_type: "Buffet", event_name: "Meridian Townhall",
      first_name: "Raj", last_name: "Patel", company: "Meridian Software",
      email: "raj.patel@example.com", phone_number: "07700 900456",
      deposit_amount: "0", remaining_balance: "3150", full_payment_date: "", payment_method: "standard",
      event_date: "2026-06-26", guests: "75", timings: "Setup 09:30, food service 12:30",
      dress_code: "Smart casual", final_event_address: "1 Finsbury Avenue, London, EC2M 2PF",
      menu: "Mediterranean grazing buffet + 3 hot dishes", dietaryallergies: "5 vegetarian, 2 halal",
      extras: "Branded napkins", staff: "4 waiting", contact_for_the_day: "Raj (office mgr)",
      set_up_and_other_notes: "Loading bay booking required.", our_notes: "Repeat client — 3rd booking.",
      quote: "", function_sheet_link: "", typeform_link: "", service_hours: "11:30 – 14:00",
      event_address: "1 Finsbury Avenue", event_citytown: "London", event_post_code: "EC2M 2PF",
      venue_setup: "Stations along east wall", drinks: "Soft Drink", kitchen: "On-site prep kitchen",
      crockery_cutlery: "Compostable", glasses: "Tumblers", mobile_bar_setup: "",
      canapes_waiters: "", notes: "",
    },
  },
  {
    id: "demo-3",
    properties: {
      dealname: "Okafor 40th Birthday BBQ", dealstage: "appointmentscheduled", pipeline: "default",
      amount: "2200", deal_currency_code: "GBP", reference_id: "TAV-1044",
      occassion: "Private Event", service_type: "BBQ", event_name: "Okafor 40th",
      first_name: "Chidi", last_name: "Okafor", company: "",
      email: "chidi.okafor@example.com", phone_number: "07700 900789",
      deposit_amount: "660", remaining_balance: "1540", full_payment_date: "", payment_method: "flexible",
      event_date: "2026-08-09", guests: "60", timings: "Food from 15:00", dress_code: "Casual",
      final_event_address: "12 Meadow Lane, St Albans, AL1 1AA",
      menu: "Smoked brisket, jerk chicken, halloumi skewers", dietaryallergies: "1 pescatarian",
      extras: "Kids' menu for 8", staff: "3 waiting, 1 chef", contact_for_the_day: "Chidi",
      set_up_and_other_notes: "Parking on driveway.", our_notes: "", quote: "",
      function_sheet_link: "", typeform_link: "", service_hours: "14:00 – 19:00",
      event_address: "12 Meadow Lane", event_citytown: "St Albans", event_post_code: "AL1 1AA",
      venue_setup: "Garden marquee", drinks: "Beer;Wine;Soft Drink", kitchen: "Mobile BBQ rig",
      crockery_cutlery: "Disposable premium", glasses: "Plastic flutes",
      mobile_bar_setup: "Small bar, 1 staff", canapes_waiters: "", notes: "Surprise party — no calls before 12.",
    },
  },
];
