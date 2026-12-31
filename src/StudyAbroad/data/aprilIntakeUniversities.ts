// University details extracted from the official flyers in
// D:\Poster_Universities\Poster_Universities (one entry per university).
// Images live in src/assets/img/april-intake: <slug>-logo / -photo / -flyer .webp
// API universities (GET /user-service/study-abroad) are matched to these by name.

export interface CampusVariant {
  label: string; // e.g. "London Campus"
  slug: string; // image slug for this variant's flyer
  tuitionUG?: string;
  tuitionPG?: string;
  location?: string;
}

export interface UniversityInfo {
  slug: string;
  match: RegExp; // matched against the API university name
  tagline: string;
  description: string; // short summary shown on the card
  locations: string;
  intakes: string; // as printed on the flyer
  programmes: string[];
  highlights: string[];
  tuitionUG?: string;
  tuitionPG?: string;
  tuitionNote?: string;
  netFees?: string;
  entry?: string[];
  scholarships: string[];
  variants?: CampusVariant[]; // extra flyers for other campuses
  photoCredit?: string; // attribution for photos not taken from the flyers
}

const OFFICIAL = "Course-specific – refer to the official university course page";

export const UNIVERSITY_INFO: UniversityInfo[] = [
  {
    slug: "aru",
    match: /anglia ruskin/i,
    tagline: "Real opportunities. A brighter tomorrow.",
    description:
      "Anglia Ruskin University offers gold-rated teaching, award-winning facilities and a wide range of courses focused on strong employability, across four locations: Cambridge, Chelmsford, Peterborough and ARU London.",
    locations: "Cambridge · Chelmsford · Peterborough · ARU London",
    intakes: "September · January · May",
    programmes: ["Business", "Computing", "Engineering", "Health", "Nursing", "Education", "Law", "Psychology", "Arts"],
    highlights: ["Gold-rated teaching", "Strong employability", "Award-winning facilities", "Wide range of courses"],
    tuitionUG: "£19,500 – £21,200 / yr",
    tuitionPG: "£19,500 – £21,200 / yr",
    netFees: "£15,500 – £17,200 / year",
    entry: ["2:2 Bachelor's"],
    scholarships: ["£4,000 scholarship"],
  },
  {
    slug: "arden",
    match: /arden/i,
    tagline: "Career-focused learning with flexible study options in the UK",
    description:
      "Arden University offers career-focused programmes with flexible study options at its London and Manchester campuses, and is ranked Top 5 in the UK for Student Experience (NSS 2025).",
    locations: "London · Manchester",
    intakes: "February · May · September · November",
    programmes: ["Business & Management", "Computing/IT", "Data Science", "Cyber Security", "Accounting & Finance", "Project Management", "Psychology", "Healthcare", "Engineering", "Marketing", "HR", "MBA"],
    highlights: ["Career-focused programmes", "Flexible study options", "Strong student support", "Top 5 in the UK for Student Experience (NSS 2025)"],
    tuitionUG: "£16,000 / yr",
    tuitionPG: "£17,500 / yr",
    netFees: "London: UG £13,500 | PG £14,000 · Manchester: UG £12,500 | PG £13,000 (eligible Nov 2026, Feb 2027 & May 2027 intakes)",
    entry: ["Varies by course. Flexible entry requirements for many programmes; relevant work experience may be considered."],
    scholarships: ["Up to £4,500 fee reduction", "Additional £3,000 Super Early Bird may apply"],
    tuitionNote: "India and Nigeria fall under Arden's Tier 2 regional category",
  },
  {
    slug: "coventry",
    match: /coventry/i,
    tagline: "Career-focused education for a brighter future",
    description:
      "Coventry University delivers career-focused education with a strong employability focus, industry links and modern facilities, with campuses in Coventry, London and Scarborough.",
    locations: "Coventry · London · Scarborough (also CU Coventry, CU London, CU Scarborough)",
    intakes: "September · November · January · March · May · July",
    programmes: ["Business", "Computing", "AI", "Cyber Security", "Engineering", "Health & Social Care", "Nursing", "Psychology", "Law", "Finance", "Design", "Automotive", "Hospitality"],
    highlights: ["Strong employability focus", "Industry links", "Modern facilities", "Wide range of career-focused courses"],
    tuitionUG: "£16,850 – £21,800 / yr (varies by course)",
    tuitionPG: "£16,850 – £21,800 / yr (varies by course)",
    netFees: "£2,500/year scholarship for eligible international students; net fee depends on the course",
    entry: ["PG: typically Bachelor's degree with 55–60%, depending on qualification/university", "IELTS 6.5 overall, 5.5 each is common"],
    scholarships: ["Coventry University Group Scholarship: £2,500 per year for eligible self-funded international UG & PG students"],
  },
  {
    slug: "keele",
    match: /keele/i,
    tagline: "Top 10 in the UK for Student Satisfaction",
    description:
      "Keele University is ranked Top 10 in the UK for Student Satisfaction. Its beautiful 600-acre self-contained campus in Staffordshire is renowned for Medicine, Law, Science and Green Technology.",
    locations: "Keele Campus (Staffordshire) – 600-acre self-contained campus",
    intakes: "September · January",
    programmes: ["Medicine", "Forensic Science", "Business Administration", "Computer Science", "Environmental Science", "Law", "Bioengineering"],
    highlights: ["Ranked Top 10 in the UK for Student Satisfaction", "Beautiful 600-acre self-contained campus in Staffordshire", "Renowned for Medicine, Law, Science & Green Technology"],
    tuitionUG: "£16,800 – £19,800 / yr",
    tuitionPG: "£17,500 – £21,000 / yr",
    netFees: "UG ~£13,800 – £16,800/yr · PG ~£12,500 – £16,000/yr (after £3,000 UG / up to £5,000 PG scholarship)",
    entry: ["UG: High School 65–70%+; IELTS 6.0 (min 5.5)", "PG: Bachelor's degree (55%+ / 2:2 equivalent); IELTS 6.5 (min 6.0)"],
    scholarships: ["Undergraduate Global Scholarship (£3,000/yr)", "Postgraduate Global Scholarship (£3,000 – £5,000)", "Keele Alumni Discount (20%)"],
  },
  {
    slug: "mdx",
    match: /middlesex/i,
    tagline: "Diverse courses. Global opportunities. A brighter future.",
    description:
      "Middlesex University London is a global university in London offering diverse courses across Business, Computing, Engineering, Health, Arts and Law.",
    locations: "London, United Kingdom",
    intakes: "January",
    programmes: ["Business", "Computing", "Engineering", "Health", "Arts", "Law"],
    highlights: ["A global university in London"],
    tuitionNote: OFFICIAL,
    entry: ["Course- and country-specific. Refer to the official course page."],
    scholarships: ["Course-, country- and intake-specific – refer to the official scholarship/funding page"],
  },
  {
    slug: "ravensbourne",
    match: /ravensbourne/i,
    tagline: "Create what's next – a specialist creative and digital university in London",
    description:
      "Ravensbourne University London is a specialist creative and digital university in London, with programmes in Digital Media, Cyber Security, IT, Design, Fashion and Business.",
    locations: "London, United Kingdom",
    intakes: "January",
    programmes: ["Digital Media", "Cyber Security", "IT", "Design", "Fashion", "Business"],
    highlights: ["Specialist creative & digital university", "Digital · Creative · Professional"],
    tuitionNote: OFFICIAL,
    entry: ["Course- and country-specific. Refer to the official course page."],
    scholarships: ["Course-, country- and intake-specific – refer to the official scholarship/funding page"],
  },
  {
    slug: "soas",
    match: /soas/i,
    tagline: "A global perspective for a more inclusive world",
    description:
      "SOAS University of London is a world-leading specialist in Asia, Africa and Middle East studies, based in Bloomsbury, central London, with an exceptionally large scholarship pool.",
    locations: "Bloomsbury, central London",
    intakes: "January",
    programmes: [
      "UG: Politics, Development Studies, Languages & Cultures, Economics, Anthropology",
      "PG: MA Global Affairs & Eurasian Studies, MSc International Business Administration, Development Studies, Law",
    ],
    highlights: ["World-leading specialist in Asia, Africa and Middle East studies", "Central London", "Exceptionally large scholarship pool"],
    tuitionUG: "£23,780 (2026/27 overseas)",
    tuitionPG: "approx. £25,320 – £28,840 (depends on programme)",
    netFees: "Course- and scholarship-specific; do not subtract a maximum award without confirmed eligibility",
    entry: ["Academic qualification + English requirement (Bachelor's certificate 2:2 or 2:1)", "Transcript, KCSE, CV and Passport"],
    scholarships: ["Current international Master's awards include £8,000 and selected £10,000 awards; exact eligibility varies by scholarship"],
  },
  {
    slug: "teesside",
    match: /teesside/i,
    tagline: "Career-focused learning. Strong employability. Great value in the UK.",
    description:
      "Teesside University, named UK University of the Year with TEF Gold teaching, offers career-focused learning, strong employability and a low cost of living, with campuses in Middlesbrough, Darlington and London.",
    locations: "Middlesbrough (main) · Darlington, North-East England · Teesside University London",
    intakes: "January",
    programmes: [
      "UG: Business, Computing, Engineering, Health & Social Care",
      "PG: MBA (CMI-accredited), MSc Computing, MSc Engineering, MSc Health-related courses",
    ],
    highlights: ["UK University of the Year", "TEF Gold teaching", "Strong employability", "Low cost of living", "London campus option"],
    tuitionUG: "£17,000",
    tuitionPG: "£17,000 (1-yr PGT) · £20,000 total (2-yr Advanced/Applied Master's) · PgDip £16,150",
    netFees: "Course- and scholarship-specific",
    entry: ["Academic qualification + English requirement", "Bachelor's certificate (2:2 or 2:1)", "Transcript, KCSE, CV and Passport"],
    scholarships: [
      "Global Excellence Scholarship: £2,000",
      "Vice-Chancellor's Scholarship: £7,000",
      "GREAT Scholarship: £10,000",
      "China Bursary: £1,000",
      "Teesside University London International Scholarship: £2,500",
    ],
  },
  {
    slug: "ulaw",
    match: /university of law/i,
    tagline: "UK's largest specialist law school",
    description:
      "The University of Law is the UK's largest specialist law school, with a 93% placement rate, campuses across the UK and an international presence in Germany and Hong Kong.",
    locations: "London (Bloomsbury & Moorgate) · Birmingham · Bristol · Guildford · Leeds · Manchester · Nottingham · Sheffield · International: Germany & Hong Kong",
    intakes: "January 2027 (applications open)",
    programmes: [
      "UG: LLB Law (incl. 2-year Accelerated LLB), Business",
      "PG: LLM (various specialisms), MSc Computer Science, MBA, GDL / LPC / BPC (professional law courses)",
    ],
    highlights: ["Applications open", "Law · Business · Technology", "93% placement rate", "Multiple UK campuses", "International presence in Germany and Hong Kong", "Expert faculty & strong industry connections"],
    scholarships: ["Refer to the official scholarship/funding page"],
  },
  {
    slug: "chester",
    match: /chester/i,
    tagline: "Study in one of the UK's historic and student-friendly cities",
    description:
      "Founded in 1839, the University of Chester offers 200+ UG and PG programmes in one of the UK's historic, student-friendly cities, with 95% graduate employment.",
    locations: "Chester, UK – Exton Park, Queen's Park, Kingsway, Wheeler, Bache Hall, Warrington & Shrewsbury",
    intakes: "January 2027",
    programmes: ["200+ UG & PG programmes across Business", "Health", "Computing", "Psychology", "Engineering", "Humanities"],
    highlights: ["Best for International Students – WhatUni Student Choice Awards 2025", "95% graduate employment", "Historic university founded in 1839"],
    tuitionUG: "~£14,950 / yr (average estimated)",
    tuitionPG: "~£15,500 / yr (average estimated)",
    scholarships: ["Eligible UG & PG students are automatically considered for an International Scholarship Award"],
  },
  {
    slug: "portsmouth",
    match: /portsmouth/i,
    tagline: "Practical learning. Strong careers. Real opportunities.",
    description:
      "The University of Portsmouth offers practical, career-focused programmes with modern facilities and placement opportunities, at its Portsmouth campus and its London campus in Waltham Forest.",
    locations: "Portsmouth Campus · London Campus (Waltham Forest)",
    intakes: "January 2027",
    programmes: ["Business", "Computing", "Engineering", "Law", "Architecture", "Health", "Psychology", "Science", "Media", "Criminology"],
    highlights: ["Strong employability focus", "Practical teaching", "Modern facilities", "Placement opportunities", "Career-focused courses", "Welcoming international community", "Competitive fees", "London campus: smaller class sizes with personalised support", "London campus: students from over 150 countries"],
    tuitionUG: "~£18,950 / yr (Portsmouth) · £16,000 – £17,500 / yr (London)",
    tuitionPG: "~£18,950 / yr (Portsmouth) · £17,000 – £19,500 / yr (London)",
    tuitionNote: "Typical international fee based on official 2026/27 guidance. Exact course fee applies.",
    scholarships: ["A range of scholarships and funding options available for international students, subject to eligibility"],
    variants: [
      {
        label: "Portsmouth Campus",
        slug: "portsmouth",
        location: "Portsmouth, UK",
        tuitionUG: "~£18,950 / yr",
        tuitionPG: "~£18,950 / yr",
      },
      {
        label: "London Campus",
        slug: "portsmouth-london",
        location: "Waltham Forest, London",
        tuitionUG: "£16,000 – £17,500 / yr",
        tuitionPG: "£17,000 – £19,500 / yr",
      },
    ],
  },
  {
    slug: "roehampton",
    match: /roehampton/i,
    tagline: "Quality education. A more affordable London.",
    description:
      "The University of Roehampton offers quality education in a more affordable part of London, with a supportive campus community, strong employability and students from over 140 countries.",
    locations: "Roehampton Campus, London, UK",
    intakes: "January 2027",
    programmes: ["Business & Management", "Computing", "Engineering", "Education", "Psychology", "Law", "Health", "Social Sciences", "Arts", "Media", "Criminology"],
    highlights: ["London university with a supportive & inclusive community", "Strong employability", "Students from over 140 countries", "A more affordable London option"],
    tuitionUG: "from £17,500 / yr",
    tuitionPG: "Course-specific – check your programme for exact fees",
    scholarships: ["Up to £4,000 for eligible international UG and PG students, with additional country-specific awards (eligibility criteria and terms apply)"],
  },
  {
    slug: "leicester",
    match: /leicester/i,
    tagline: "A Russell Group university with a global impact",
    description:
      "The University of Leicester is a Russell Group university known for research excellence and strong employability, welcoming students from over 150 countries.",
    locations: "Leicester, UK (main campus)",
    intakes: "January 2027",
    programmes: ["Business & Management", "Computer Science & Data", "Engineering", "Health & Life Sciences", "Law", "Economics", "Social Sciences", "Natural Sciences"],
    highlights: ["Russell Group", "Research excellence", "Students from over 150 countries", "Strong employability"],
    tuitionUG: "£24,375 / yr",
    tuitionPG: "£22,375 / yr",
    scholarships: ["UG International Citizens of Change: up to £10,000 per year", "PG Global Excellence Award: £7,000 (limited awards)", "Eligibility criteria and terms apply"],
  },
  {
    slug: "uwtsd",
    match: /trinity saint david/i,
    tagline: "Practical, career-focused and supportive university experience across Wales",
    description:
      "University of Wales Trinity Saint David offers a practical, career-focused and supportive university experience across its campuses in Carmarthen, Swansea, Lampeter and Cardiff.",
    locations: "Carmarthen · Swansea · Lampeter · Cardiff",
    intakes: "January 2027",
    programmes: ["Business", "MBA", "Management", "Computing", "Data Science", "Engineering", "Education", "Arts", "Health"],
    highlights: ["Career-focused learning", "Supportive student environment", "Multiple campuses across Wales", "Broad vocational and professional course portfolio"],
    tuitionUG: "~£15,600 / yr",
    tuitionPG: "~£17,500 / yr",
    tuitionNote: "Estimated international tuition fee. Exact fee depends on programme and entry year.",
    entry: ["Course- and country-specific entry requirements apply"],
    scholarships: ["International scholarships and bursaries available", "Selected postgraduate scholarships up to £3,000"],
  },
  // ---- No flyer in the folder: basic details + Wikimedia Commons photo ----
  {
    slug: "lancaster",
    match: /lancaster/i,
    tagline: "A collegiate, research-intensive university on a parkland campus",
    description:
      "Lancaster University is a collegiate, research-intensive university with a self-contained parkland campus at Bailrigg, just outside the city of Lancaster.",
    locations: "Bailrigg campus, Lancaster, UK",
    intakes: "",
    programmes: ["Business & Management", "Computing", "Engineering", "Law", "Psychology", "Health & Medicine", "Arts & Social Sciences"],
    highlights: ["Collegiate university with a strong campus community", "Research-intensive teaching", "Self-contained campus just outside Lancaster city"],
    tuitionNote: OFFICIAL,
    entry: ["Course- and country-specific. Our counsellors will confirm requirements for your profile."],
    scholarships: ["Refer to the official scholarship/funding page – our counsellors will check your eligibility"],
    photoCredit: "Photo: Lancaster University Chaplaincy Centre – Wikimedia Commons (public domain)",
  },
  {
    slug: "rcl",
    match: /regent college/i,
    tagline: "Career-focused higher education in London",
    description:
      "Regent College London provides career-focused higher education from its London campuses, including Kingsbury.",
    locations: "London, UK (including Kingsbury campus)",
    intakes: "",
    programmes: ["Business", "Health & Social Care", "Computing"],
    highlights: ["London-based campuses", "Career-focused programmes", "Our counsellors will confirm current courses for April 2027"],
    tuitionNote: OFFICIAL,
    entry: ["Course- and country-specific. Our counsellors will confirm requirements for your profile."],
    scholarships: ["Refer to the official scholarship/funding page – our counsellors will check your eligibility"],
    photoCredit: "Photo: Matt Brown, Regent College London, Kingsbury – Wikimedia Commons, CC BY 4.0",
  },
];

export const findUniversityInfo = (name: string): UniversityInfo | undefined =>
  UNIVERSITY_INFO.find((u) => u.match.test(name));

// Image lookup (webpack require.context keeps the build free of 48 manual imports)
const imageContext = (require as any).context(
  "../../assets/img/april-intake",
  false,
  /\.webp$/,
);
const imagePaths = new Set<string>(imageContext.keys());

export const aprilImage = (
  slug: string,
  kind: "logo" | "photo" | "flyer",
): string | undefined => {
  const path = `./${slug}-${kind}.webp`;
  if (!imagePaths.has(path)) return undefined;

  const mod = imageContext(path);
  return mod.default || mod;
};
