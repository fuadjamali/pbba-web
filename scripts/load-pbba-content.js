// Loads PBBA's content (docs/pbba-site-content.md) into the database in place of the template's
// sample content.
//
//   node --env-file=.env.local scripts/load-pbba-content.js
//
// Run it once, after the site has been opened at least once (tables are created on first use).
// It REPLACES the slides, menu, partners, board, news and gallery, so it refuses to run on a
// database that no longer holds the template's sample content. Pass --force to override.

const { Pool } = require("pg");

const IMG = "/images/pbba";

const ABOUT = [
  "Portsmouth Bangladesh Business Association (PBBA) is a not-for-profit organisation formed to support local businesses and strengthen economic ties between Portsmouth and Bangladesh. We work with Portsmouth City Council, the University of Portsmouth and other local organisations.",
  "A board of volunteer directors leads the association. They have links with local businesses, the Bangladesh High Commission in the UK, the British Embassy in Bangladesh and business chambers in both countries.",
  "Networking: Events that bring local businesses together.",
  "Training: Seminars, training and conferences for members.",
  "New businesses: Support for start-ups and new ventures.",
  "Apprenticeships: Backing for apprenticeships and women in business.",
  "Representation: A voice for local business views.",
  "Portsmouth: Promoting the city and its international links.",
  "We encourage TIES (Trade, Investment, Education and Sustainability), promote bilateral trade between Bangladesh, the UK and the European Community, and aim to attract and keep a diverse membership.",
  "Membership is currently free. It is open to individuals in business, companies, organisations, educational establishments and anyone interested in Portsmouth's development.",
].join("\n\n");

const BOARD = [
  ["Board of Directors", "Volunteer directors of the association.", [
    ["Mr Raja Ali", "Chairperson"],
    ["Mrs Shipa Ahmed Khan", "Vice Chair"],
    ["Mr Mohammad Miah", "General Secretary"],
    ["Mrs Rowshonara Reza", "Assistant Secretary"],
    ["Mrs Salina Ahmed", "Treasurer"],
  ]],
  ["Executive Board Members", null, [
    ["Mr Faz Ahmed", "Executive Board Member"],
    ["Mr Samuj Ali", "Executive Board Member"],
    ["Mr Kadir Miah", "Executive Board Member"],
    ["Mr Mosud Miah", "Executive Board Member"],
  ]],
];

const NEWS = [
  {
    slug: "trade-mission-to-bangladesh-2019",
    title: "Trade Mission to Bangladesh (15th–22nd November 2019)",
    summary: "PBBA and Portsmouth City Council invited businesses to join a trade mission to Bangladesh.",
    description: "Bangladesh was projected to reach 8.1% GDP growth, ahead of China, India and the Philippines. PBBA and Portsmouth City Council invited businesses to join them on a trade mission from 15th to 22nd November 2019.",
    image: `${IMG}/trade-mission-bd.png`,
    published: "2019-10-01",
    eventDate: "2019-11-15",
    location: "Bangladesh",
  },
  {
    slug: "pre-trade-mission-briefing-2019",
    title: "Pre Trade Mission Briefing (28th August 2019)",
    summary: "PBBA's first official meeting, ahead of the trade mission.",
    description: "PBBA held its first official meeting on 28th August 2019, filmed and aired by Europe Ntv. Joe Hall of the University of Portsmouth was Master of Ceremony, and speakers included Steve Pitt of Portsmouth City Council.",
    image: `${IMG}/meeting.jpg`,
    published: "2019-08-28",
    eventDate: "2019-08-28",
    location: "Portsmouth",
  },
];

const PARTNERS = [
  ["Portsmouth City Council", `${IMG}/pcc.png`],
  ["Portsmouth Waterfront", `${IMG}/portsmouth-waterfront-city.png`],
  ["University of Portsmouth", `${IMG}/uop.png`],
];

const PHOTOS = [
  ["members.jpg", "PBBA members"],
  ["members2.jpg", "PBBA members at an event"],
  ["flags.jpg", "Bangladesh and UK flags"],
  ["meeting.jpg", "A PBBA meeting"],
  ["first-event.png", "PBBA's first event"],
];

// label, address, highlighted as a button
const MENU = [
  // Not plain "About": lib/navItems.js adds two sub-items under a menu item with that name.
  ["About PBBA", "#about", false],
  ["Our Board", "/team", false],
  ["News & Events", "/news-events", false],
  ["Gallery", "/gallery", false],
  ["Contact", "#contact-info", false],
  ["Join PBBA", "/join", true],
];

const HEADINGS = [
  ["partners", "Proudly working with", null],
  ["team", "Our Board", "Volunteer directors supporting local business."],
  ["newsEvents", "News & Events", "Trade missions and briefings."],
  ["gallery", "Gallery", "Members and events."],
  ["endorsements", "Messages of Support", null],
  ["enquiryForm", "Get in touch", "Send us a question or a message."],
  ["map", "Find us", null],
  ["footer", "Join PBBA", "Membership is currently free."],
];

const OFF = ["stats", "howItWorks", "products", "portfolio", "blog", "reviews", "certifications",
  "booking", "cart", "members", "visionMission", "history"];
const ON = ["hero", "about", "partners", "team", "newsEvents", "gallery", "enquiryForm", "joinForm", "endorsements", "bangladesh", "map", "footer"];

// The wording of the /join page, as on the old site.
const JOIN = {
  heading: "Join PBBA",
  intro: "Membership is currently free.\n\nMembership to PBBA is open to any individual who is in a business, part of a company, organisation, educational establishment or any individual with an interest in the development and progress of Portsmouth City.\n\nMembership is not limited to those from the Bangladeshi Diaspora, or only from the Portsmouth area. The membership is extended to all community groups and to all individuals from all backgrounds, with the interest of promoting Portsmouth City and businesses.",
  benefits: "Meet & network with different types of businesses and organisations\nPromote your business in the community increasing your reach\nInvitation to business seminars, training and conferences",
  terms: "PBBA will hold your details on our database. PBBA will send out information, newsletters or leaflets which will promote PBBA events and workshops. From time to time PBBA may email you information on training, workshops and courses including other local and national initiatives that may be of interest to you. PBBA may also forward relevant information from other organisations, including their events and any offers, however in doing so PBBA does not take responsibility or endorse the activities that they may be promoting. It will be your individual responsibility if you choose to engage with other organisations. PBBA will not share your details with any other organisations or with a third party. You can de-register anytime by emailing us at info@pbba.org.uk",
};

// Quotes as published on the old site.
const QUOTES = [
  ["Joe Hall","Global Engagement Officer","University of Portsmouth","joe-hall.png","The University of Portsmouth is very pleased to support and work with the Portsmouth Bangladesh Business Association. The work to support and encourage collaborations with the Portsmouth community is something which the University actively champions and would like to take part with. This will allow not only for a great network for incoming students from Bangladesh but also to foster strong links between the community and University in ways which benefit both parties"],
  ["Mark Pembleton","Economic Growth Manager","Portsmouth City Council","mark-pembleton.png","Portsmouth City Council Economic Growth Team is delighted to be working closely with the PBBA to boost the existing very significant economic contribution the Portsmouth Bangladeshi Business community makes to the economy of Portsmouth and working jointly to realise the even greater potential it has. We are also excited to be working with the PBBA to establish a sister city link with Sylhet in Bangladesh and jointly working on education, trade and investment links and missions between our great cities and our great countries"],
];

// Extra banner pictures of Bangladesh, and the "About Bangladesh" section, in the old site's words.
const BANGLADESH_SLIDES = [
  [2,"Trade and Investment","Promote and strengthen bilateral trade between Bangladesh and the UK and the European Community.","bd-sunset"],
  [3,"About Bangladesh","Two times smaller than the UK but home to over 160 million people. What makes Bangladesh unique?","bd-village"],
];
const BANGLADESH_TEXT = "Two times smaller than the UK but home to over 160 million people. What makes Bangladesh unique?";
const BANGLADESH_PHOTOS = ["bd-sunset.jpg","bd-buildings.jpg","bd-village-trees.jpg","city.jpg"];

async function load(db) {
  await db.query(
    `UPDATE business_info SET name=$1, tagline=$2, description=$3, domain=$4, updated_at=now() WHERE id=1`,
    ["Portsmouth Bangladesh Business Association", "Connecting business in Portsmouth and Bangladesh",
      "A not-for-profit organisation supporting local businesses and economic ties between Portsmouth and Bangladesh.",
      "pbba.org.uk"]
  );
  await db.query("ALTER TABLE business_info ADD COLUMN IF NOT EXISTS copyright_text VARCHAR(255)");
  await db.query("ALTER TABLE business_info ADD COLUMN IF NOT EXISTS privacy_url VARCHAR(500)");
  await db.query(
    "UPDATE business_info SET copyright_text=$1, privacy_url=$2 WHERE id=1",
    ["© Copyright 2021 – Portsmouth Bangladesh Business Association", "https://www.pbba.org.uk/privacy"]
  );
  await db.query("UPDATE branding SET logo_url=$1, updated_at=now() WHERE id=1", [`${IMG}/2020pbba-final-logo.png`]);
  await db.query("UPDATE root_alert SET enabled=false, message=$1, updated_at=now() WHERE id=1", [""]);
  await db.query(
    `UPDATE contact_info SET heading='Contact Us', subheading=$1, address=$2, phone=$3, email=$4,
       enabled=true, updated_at=now() WHERE id=1`,
    ["Get in touch with the association.",
      "St. George's Business Centre, 9 St George's Square, Portsmouth, PO1 3EZ",
      "07508 612 486", "info@pbba.org.uk"]
  );
  await db.query(
    `UPDATE social_settings SET whatsapp_number=NULL, whatsapp_group_url=NULL,
       facebook_url=$1, facebook_enabled=true, linkedin_url=$2, linkedin_enabled=true,
       x_url=NULL, x_enabled=false, instagram_url=NULL, instagram_enabled=false,
       tiktok_url=NULL, tiktok_enabled=false, youtube_url=NULL, youtube_enabled=false,
       updated_at=now() WHERE id=1`,
    ["https://www.facebook.com/portsmouthbangladesh",
      "https://www.linkedin.com/company/pbba-portsmouth-bangladesh-business-association/"]
  );

  // The application tables are normally made on first visit; make sure the text row's exists.
  await db.query(
    `CREATE TABLE IF NOT EXISTS membership_form (id INT PRIMARY KEY, heading VARCHAR(255) NOT NULL,
       intro TEXT NOT NULL, benefits TEXT NOT NULL, terms TEXT NOT NULL,
       updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`
  );
  await db.query(
    `INSERT INTO membership_form (id, heading, intro, benefits, terms) VALUES (1, $1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE SET heading=$1, intro=$2, benefits=$3, terms=$4, updated_at=now()`,
    [JOIN.heading, JOIN.intro, JOIN.benefits, JOIN.terms]
  );

  await db.query("DELETE FROM hero_slides");
  // The split banner's columns (lib/heroSlides.js adds them too, on first use).
  await db.query(`
    ALTER TABLE hero_slides
      ADD COLUMN IF NOT EXISTS secondary_image VARCHAR(500),
      ADD COLUMN IF NOT EXISTS badge_text VARCHAR(120),
      ADD COLUMN IF NOT EXISTS image_caption VARCHAR(80),
      ADD COLUMN IF NOT EXISTS secondary_caption VARCHAR(80)
  `);
  // First slide: Portsmouth and Dhaka side by side.
  await db.query(
    `INSERT INTO hero_slides (display_order, heading, subheading, media_type, background_image, background_image_mobile,
       primary_cta_label, primary_cta_href, secondary_cta_label, secondary_cta_href,
       secondary_image, badge_text, image_caption, secondary_caption)
     VALUES (1, $1, $2, 'image', $3, $4, 'Join PBBA', '/join', 'Learn more', '#about', $5, $6, $7, $8)`,
    ["Portsmouth × Bangladesh", "Supporting local businesses and strengthening economic ties between Portsmouth and Bangladesh.",
      `${IMG}/spinnaker.jpg`, `${IMG}/spinnaker-mobile.jpg`, `${IMG}/bd-day.jpg`,
      "Membership is currently free", "Portsmouth, UK", "Dhaka, Bangladesh"]
  );

  for (const [order, heading, subheading, file] of BANGLADESH_SLIDES) {
    await db.query(
      `INSERT INTO hero_slides (display_order, heading, subheading, media_type, background_image,
         background_image_mobile, primary_cta_label, primary_cta_href, secondary_cta_label, secondary_cta_href)
       VALUES ($1, $2, $3, 'image', $4, $5, 'Join PBBA', '/join', 'Learn more', '#bangladesh')`,
      [order, heading, subheading, `${IMG}/${file}.jpg`, `${IMG}/${file}-mobile.jpg`]
    );
  }
  await db.query(
    `CREATE TABLE IF NOT EXISTS bangladesh_info (id INT PRIMARY KEY, heading VARCHAR(255) NOT NULL,
       body TEXT, map_image VARCHAR(500), photos TEXT[] NOT NULL DEFAULT '{}',
       updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`
  );
  await db.query(
    `INSERT INTO bangladesh_info (id, heading, body, map_image, photos) VALUES (1, 'About Bangladesh', $1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET body=$1, map_image=$2, photos=$3, updated_at=now()`,
    [BANGLADESH_TEXT, `${IMG}/bangladesh-map.webp`, BANGLADESH_PHOTOS.map((file) => `${IMG}/${file}`)]
  );

  await db.query(
    "UPDATE about_info SET heading='About PBBA', body=$1, image=$2, image_position='left', updated_at=now() WHERE id=1",
    [ABOUT, `${IMG}/members.jpg`]
  );

  await db.query(
    `CREATE TABLE IF NOT EXISTS endorsements (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL,
       job_title VARCHAR(255), organisation VARCHAR(255), quote TEXT NOT NULL, photo VARCHAR(500),
       display_order INT NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`
  );
  await db.query("DELETE FROM endorsements");
  for (const [i, [name, jobTitle, organisation, photo, quote]] of QUOTES.entries()) {
    await db.query(
      `INSERT INTO endorsements (name, job_title, organisation, quote, photo, display_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [name, jobTitle, organisation, quote, `${IMG}/${photo}`, i + 1]
    );
  }

  await db.query("DELETE FROM partners");
  for (const [i, [name, logo]] of PARTNERS.entries()) {
    await db.query(
      "INSERT INTO partners (name, logo, status, display_order) VALUES ($1, $2, 'Active', $3)",
      [name, logo, i + 1]
    );
  }

  await db.query("DELETE FROM team_members");
  await db.query("DELETE FROM teams");
  await db.query("DELETE FROM people");
  let number = 0;
  for (const [t, [team, description, members]] of BOARD.entries()) {
    const { rows: [{ id: teamId }] } = await db.query(
      "INSERT INTO teams (name, description, display_order, show_on_home) VALUES ($1, $2, $3, true) RETURNING id",
      [team, description, t + 1]
    );
    for (const [m, [name, title]] of members.entries()) {
      const idNo = `PBBA-${String(++number).padStart(2, "0")}`;
      const { rows: [{ id: personId }] } = await db.query(
        "INSERT INTO people (id_no, name) VALUES ($1, $2) RETURNING id",
        [idNo, name]
      );
      await db.query(
        `INSERT INTO team_members (id_no, name, title, team_id, person_id, active, show_on_home, display_order)
         VALUES ($1, $2, $3, $4, $5, true, true, $6)`,
        [idNo, name, title, teamId, personId, m + 1]
      );
    }
  }

  await db.query("DELETE FROM news_events");
  for (const n of NEWS) {
    await db.query(
      `INSERT INTO news_events (slug, type, title, summary, description, image, published_date, event_date, event_location)
       VALUES ($1, 'Event', $2, $3, $4, $5, $6, $7, $8)`,
      [n.slug, n.title, n.summary, n.description, n.image, n.published, n.eventDate, n.location]
    );
  }

  await db.query("DELETE FROM gallery_photos");
  for (const [file, caption] of PHOTOS) {
    await db.query("INSERT INTO gallery_photos (image, caption) VALUES ($1, $2)", [`${IMG}/${file}`, caption]);
  }

  await db.query("DELETE FROM nav_items");
  for (const [i, [label, href, cta]] of MENU.entries()) {
    await db.query(
      "INSERT INTO nav_items (label, href, cta, highlight, display_order) VALUES ($1, $2, $3, false, $4)",
      [label, href, cta, i + 1]
    );
  }

  for (const [key, heading, subheading] of HEADINGS) {
    await db.query(
      "UPDATE section_headings SET heading=$2, subheading=$3, updated_at=now() WHERE section_key=$1",
      [key, heading, subheading]
    );
  }

  // Home page order. News is its own section, not a side column.
  await db.query(
    "UPDATE home_layout SET layout_name='custom', section_order=$1, updated_at=now()",
    [JSON.stringify(["trustedBy", "about", "newsEvents", "endorsements", "bangladesh", "gallery", "team", "map", "contactInfo", "enquiryForm"])]
  );

  for (const [modules, enabled] of [[OFF, false], [ON, true]]) {
    for (const name of modules) {
      await db.query(
        `INSERT INTO module_settings (module_name, enabled) VALUES ($1, $2)
         ON CONFLICT (module_name) DO UPDATE SET enabled=$2, updated_at=now()`,
        [name, enabled]
      );
    }
  }
}

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = await pool.connect();
  try {
    const { rows } = await db.query("SELECT name FROM business_info WHERE id = 1");
    if (rows[0]?.name !== "Swap Web Suite" && !process.argv.includes("--force")) {
      throw new Error("This database already has its own content. Run with --force to replace it.");
    }
    await db.query("BEGIN");
    await load(db);
    await db.query("COMMIT");
    console.log("PBBA content loaded.");
  } catch (err) {
    await db.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    db.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
