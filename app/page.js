import Link from "next/link";
import {
  IconMapPin,
  IconPhone,
  IconMail,
  IconCalendarEvent,
  IconSpeakerphone,
  IconArticle,
  IconStar,
  IconBrandWhatsapp,
  IconUserPlus,
  IconUsers,
  IconSparkles,
} from "@tabler/icons-react";
import SiteHeader from "@/components/SiteHeader";
import EnquiryForm from "@/components/EnquiryForm";
import VisitTracker from "@/components/VisitTracker";
import CookieConsent from "@/components/CookieConsent";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import BackToTopButton from "@/components/BackToTopButton";
import CategoryFilter from "@/components/CategoryFilter";
import ImageTextSection from "@/components/ImageTextSection";
import siteConfig from "@/config/site";
import { buildLocalBusinessJsonLd } from "@/lib/structuredData";
import { getSiteUrl, getAssetBaseUrl } from "@/lib/siteUrl";
import { getProducts, getProductCategories } from "@/lib/products";
import { getContactInfo } from "@/lib/contactInfo";
import { getSocialSettings, getWhatsappHref } from "@/lib/socialSettings";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getActiveHeroSlides, getHeroSettings } from "@/lib/heroSlides";
import HeroCarousel from "@/components/HeroCarousel";
import { getAllLegalPages } from "@/lib/legalPages";
import { getSectionHeadings } from "@/lib/sectionHeadings";
import { getNavTree } from "@/lib/navItems";
import { getSiteText } from "@/lib/siteText";
import { getReviews } from "@/lib/reviews";
import { getApprovedTestimonials, getTestimonialStats } from "@/lib/testimonials";
import { getEndorsements } from "@/lib/endorsements";
import { getBangladeshInfo } from "@/lib/bangladesh";
import { getAboutInfo } from "@/lib/aboutInfo";
import { getVisionMissionInfo } from "@/lib/visionMissionInfo";
import { getHistoryInfo } from "@/lib/historyInfo";
import { getRecentPosts } from "@/lib/blog";
import { getActiveTeamsWithMembers } from "@/lib/teamMembers";
import { getActivePartners } from "@/lib/partners";
import { getRecentItems } from "@/lib/newsEvents";
import { getStats } from "@/lib/stats";
import { getSteps } from "@/lib/howItWorks";
import { getRecentPhotos } from "@/lib/gallery";
import GalleryGrid from "@/components/GalleryGrid";
import { getPortfolioItems } from "@/lib/portfolio";
import { getCertifications } from "@/lib/certifications";
import { getModuleStates, isEnabled, isPublicPathEnabled } from "@/lib/plan";
import { getHomeLayout } from "@/lib/homeLayout";
import { TIERS } from "@/lib/planFeatures";
import { HOW_IT_WORKS_ICONS } from "@/lib/howItWorksIcons";
import CountUp from "@/components/CountUp";
import SiteFooter from "@/components/SiteFooter";
import ScrollToHash from "@/components/ScrollToHash";
import { parseOffices } from "@/lib/offices";
import { nameInitial } from "@/lib/nameInitial";

// ISR: cached for up to an hour, but /admin/products' Server Actions call revalidatePath("/")
// on every create/update/delete, so admin edits actually show up immediately — this window is
// just a safety net, not the primary way updates propagate.
export const revalidate = 3600;

export async function generateMetadata() {
  const business = await getBusinessInfo();
  const title = `${business.name} — ${business.tagline}`;
  const url = getSiteUrl(business);
  // Explicit, always-reachable image URL — see lib/siteUrl.js's getAssetBaseUrl comment for why
  // this can't just be left to Next's automatic file-convention resolution once canonical/og:url
  // point at a domain (the client's real eventual one) other than where this is actually live.
  const images = [`${getAssetBaseUrl()}/opengraph-image`];
  return {
    title,
    description: business.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description: business.description,
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: business.description,
      images,
    },
  };
}

export default async function Home({ searchParams }) {
  // Sections belonging to a module outside this deployment's plan (or switched off via Feature
  // Config) are forced to null here, so every `{section && (...)}` check below "just works"
  // without any further plan checks.
  // contactInfo is fetched here (not in the big Promise.all below, where it used to live)
  // because filteredNav needs its `enabled` flag — that section's on/off state lives on the
  // contact_info row itself (lib/contactInfo.js), not in module_settings like every other
  // Feature Config toggle, so it can't go through moduleStates/isPublicPathEnabled.
  const [
    moduleStates,
    contactInfo,
    socialSettings,
    business,
    heroSlides,
    legalPages,
    sectionHeadings,
    navTree,
    siteText,
    homeLayout,
    heroSettings,
  ] = await Promise.all([
    getModuleStates(),
    getContactInfo(),
    getSocialSettings(),
    getBusinessInfo(),
    getActiveHeroSlides(),
    getAllLegalPages(),
    getSectionHeadings(),
    getNavTree(),
    getSiteText(),
    getHomeLayout(),
    getHeroSettings(),
  ]);
  const publishedLegalPages = legalPages.filter((p) => p.enabled);
  const { plans } = siteConfig;
  const {
    howItWorks,
    portfolio,
    gallery,
    reviews,
    certifications,
    team,
    blog,
    newsEvents,
    enquiryForm,
    map,
    products,
    partners,
  } = sectionHeadings;

  const cartEnabled = isEnabled("cart", moduleStates);
  const membersEnabled = isEnabled("members", moduleStates);
  const themesEnabled = isEnabled("themes", moduleStates);
  const footerEnabled = isEnabled("footer", moduleStates);
  const productsEnabled = isEnabled("products", moduleStates);
  const statsEnabled = isEnabled("stats", moduleStates);
  const partnersEnabled = isEnabled("partners", moduleStates);
  // Home Page Layout (Settings → Home Page Layout, lib/homeLayout.js): a CSS `order` per
  // section rather than actually rearranging the JSX below — every section stays exactly where
  // it already was in the file, in Default order; a Custom layout just gives each one a
  // different `order` value via this map, and <main> below is a column flexbox so `order` is
  // what actually decides visual position. Deliberately not real DOM reordering: with ~18
  // sections each carrying nontrivial markup, moving the JSX itself would have meant a much
  // larger, much riskier rewrite for the same visual result. The trade-off is real and worth
  // knowing: assistive tech and keyboard tab order follow DOM order, not this CSS order, so a
  // heavily reordered Custom layout can read/tab in a different sequence than it displays.
  // Hero and Footer are never in this map — they get hardcoded order values below instead,
  // -1 and 999, so they always stay first/last regardless of what's in a custom order.
  const sectionOrder = Object.fromEntries(homeLayout.sectionOrder.map((key, i) => [key, i]));
  // Sidebar Layout (the third Home Page Layout preset): whichever section the admin picked as
  // homeLayout.asideContent (News & Events, Blog, or Reviews) moves out of the ordered
  // main-column flow above and into an aside next to it — already-feed-shaped content is the
  // natural fit for a narrow column (a grid of product cards or the pricing table wouldn't read
  // well squeezed into one). Only meaningful, and only takes a grid column, when that section is
  // actually enabled and has items — otherwise there's nothing to put beside the main column, so
  // it renders as a single column same as Default.
  const isSidebarLayout = homeLayout.layoutName === "sidebar";
  const isFillWidth = homeLayout.contentWidth === "fill";
  // Fill (Home Page Layout → Fill browser width) is common to all three layouts. "Contained"
  // (off) is every section's existing max-w-6xl, pixel-identical to how the page has always
  // rendered — this toggle is additive, never a silent change to the current default look.
  // "Fill" swaps that to max-w-none so the same sections stretch edge to edge on a wide monitor.
  // Deliberately NOT applied to sections with their own narrower reading-width choice regardless
  // of Fill — Contact Info and Send an Enquiry (a form/short info block, not a grid, has no
  // business spanning 1900px) and the text-only fallback inside ImageTextSection.js (About/
  // Vision/History with no image — a paragraph of body text, same reasoning).
  const sectionMaxW = isFillWidth ? "max-w-none" : "max-w-6xl";
  // Drops any nav item (or child of a group) whose module isn't in this deployment's plan,
  // and drops a group entirely if every one of its children got filtered out — same pattern
  // as the admin nav's filterNav in app/admin/(protected)/layout.js.
  const isNavHrefEnabled = (href) =>
    href === "#contact-info" ? contactInfo.enabled : isPublicPathEnabled(href, moduleStates);
  const filteredNav = navTree
    .map((item) => {
      if (!item.children) return item;
      const children = item.children.filter((child) => isNavHrefEnabled(child.href));
      return children.length > 0 ? { ...item, children } : null;
    })
    .filter((item) => item && (item.children || isNavHrefEnabled(item.href)));

  const params = await searchParams;
  const selectedCategory = params?.category || "";

  const [
    productItems,
    productCategories,
    reviewItems,
    testimonials,
    testimonialStats,
    aboutInfo,
    visionMissionInfo,
    historyInfo,
    recentPosts,
    teamGroups,
    partnerItems,
    recentNewsEvents,
    statItems,
    howItWorksSteps,
    recentPhotos,
    portfolioItems,
    certificationItems,
    endorsementItems,
    bangladeshInfo,
  ] = await Promise.all([
    getProducts({ category: selectedCategory || undefined }),
    getProductCategories(),
    getReviews(),
    isEnabled("reviews", moduleStates) ? getApprovedTestimonials(6) : Promise.resolve([]),
    isEnabled("reviews", moduleStates)
      ? getTestimonialStats()
      : Promise.resolve({ count: 0, average: 0 }),
    getAboutInfo(),
    isEnabled("visionMission", moduleStates) ? getVisionMissionInfo() : Promise.resolve(null),
    isEnabled("history", moduleStates) ? getHistoryInfo() : Promise.resolve(null),
    isEnabled("blog", moduleStates) ? getRecentPosts(3) : Promise.resolve([]),
    getActiveTeamsWithMembers(),
    getActivePartners(),
    isEnabled("newsEvents", moduleStates) ? getRecentItems(3) : Promise.resolve([]),
    statsEnabled ? getStats() : Promise.resolve([]),
    isEnabled("howItWorks", moduleStates) ? getSteps() : Promise.resolve([]),
    isEnabled("gallery", moduleStates) ? getRecentPhotos(10) : Promise.resolve([]),
    isEnabled("portfolio", moduleStates) ? getPortfolioItems() : Promise.resolve([]),
    isEnabled("certifications", moduleStates) ? getCertifications() : Promise.resolve([]),
    isEnabled("endorsements", moduleStates) ? getEndorsements() : Promise.resolve([]),
    isEnabled("bangladesh", moduleStates) ? getBangladeshInfo() : Promise.resolve(null),
  ]);

  const footerWhatsappHref = getWhatsappHref(
    socialSettings,
    socialSettings.footer_whatsapp_message || socialSettings.whatsapp_message
  );

  // Sidebar Layout's aside content — one of three already-feed-shaped sections, admin's choice
  // (homeLayout.asideContent). Each has its own item shape (dated + typed for News & Events,
  // dated for Blog, rated + quoted for Reviews), so this builds one normalized `asideItems` list
  // (icon, date badge or rating, title/quote, optional link) the JSX below can render generically,
  // rather than three near-duplicate card layouts.
  const ASIDE_SOURCES = {
    newsEvents: {
      heading: newsEvents.heading,
      enabled: isEnabled("newsEvents", moduleStates) && recentNewsEvents.length > 0,
      viewAllHref: "/news-events",
      viewAllLabel: "View all news & events",
      items: recentNewsEvents.map((item) => ({
        key: item.slug,
        href: `/news-events/${item.slug}`,
        date: item.published_date,
        badge: item.type,
        icon: item.type === "Event" ? "event" : "news",
        title: item.title,
      })),
    },
    blog: {
      heading: blog.heading,
      enabled: isEnabled("blog", moduleStates) && recentPosts.length > 0,
      viewAllHref: "/blog",
      viewAllLabel: "View all posts",
      items: recentPosts.map((post) => ({
        key: post.slug,
        href: `/blog/${post.slug}`,
        date: post.published_date,
        badge: null,
        icon: "article",
        title: post.title,
      })),
    },
    reviews: {
      heading: reviews.heading,
      enabled: isEnabled("reviews", moduleStates) && testimonials.length > 0,
      viewAllHref: "/leave-a-review",
      viewAllLabel: "Leave us a review",
      items: testimonials.map((t) => ({
        key: t.id,
        href: null,
        rating: t.rating,
        quote: t.body,
        author: t.author_name,
        icon: "star",
      })),
    },
  };
  // homeLayout.asideContent is a checkbox multi-select now, not a single choice — one stacked
  // card per selected-and-enabled source, always in this fixed order (not selection order,
  // for predictability) regardless of which order the admin ticked the boxes in.
  const activeAsideList = ["newsEvents", "blog", "reviews"]
    .filter((key) => homeLayout.asideContent?.includes(key))
    .map((key) => ({ key, ...ASIDE_SOURCES[key] }))
    .filter((source) => source.enabled);
  const showAside = isSidebarLayout && activeAsideList.length > 0;
  const asideTypeIcon = { event: IconCalendarEvent, news: IconSpeakerphone, article: IconArticle };

  // Built once, placed on whichever side homeLayout.asidePosition picks below — a plain JS
  // variable holding JSX is safe to reference in two mutually-exclusive branches like this,
  // since only one of them ever actually renders it. `sticky` sits on the outer stack (not each
  // card) so multiple cards scroll together as one unit. Ends with a single shared WhatsApp
  // quick-chat CTA (same link the footer's own button uses) below every card, rather than one
  // per card, so the sidebar earns its space on every page view without repeating itself.
  const asideNode = showAside && (
    <aside className="w-full min-w-0">
      <div className="sticky top-24 space-y-4">
        {activeAsideList.map((source) => (
          <div
            key={source.key}
            data-reveal="" className="overflow-hidden rounded-xl glass-surface shine bg-surface shadow-sm"
          >
            <div className="border-b border-border bg-surface-alt px-5 py-4">
              <h2 className="text-lg font-bold text-foreground">{source.heading}</h2>
            </div>
            <ul className="divide-y divide-border">
              {source.items.map((item) => {
                const Content =
                  item.icon === "star" ? (
                    <div className="flex gap-3 px-5 py-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <IconStar size={18} className="fill-current" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-foreground">&ldquo;{item.quote}&rdquo;</p>
                        <p className="mt-1 text-xs font-medium text-muted">— {item.author}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-3 px-5 py-4">
                      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <span className="text-[10px] font-bold uppercase leading-none">
                          {new Date(item.date).toLocaleDateString(undefined, { month: "short" })}
                        </span>
                        <span className="text-base font-bold leading-none">
                          {new Date(item.date).getDate()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        {item.badge && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                            {(() => {
                              const Icon = asideTypeIcon[item.icon];
                              return Icon ? <Icon size={12} /> : null;
                            })()}
                            {item.badge}
                          </span>
                        )}
                        <p className="mt-0.5 truncate text-sm font-semibold text-foreground group-hover:text-accent">
                          {item.title}
                        </p>
                      </div>
                    </div>
                  );
                return (
                  <li key={item.key} className="group">
                    {item.href ? (
                      <a href={item.href} className="block hover:bg-surface-alt">
                        {Content}
                      </a>
                    ) : (
                      Content
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-border p-4">
              <a
                href={source.viewAllHref}
                className="block rounded-lg border border-border py-2 text-center text-sm font-medium text-foreground hover:bg-surface-alt"
              >
                {source.viewAllLabel} &rarr;
              </a>
            </div>
          </div>
        ))}
        {footerWhatsappHref && (
          <a
            href={footerWhatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-glossy shine flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold text-primary-foreground"
          >
            <IconBrandWhatsapp size={16} />
            Chat on WhatsApp
          </a>
        )}
      </div>
    </aside>
  );
  const jsonLd = buildLocalBusinessJsonLd({ business, address: contactInfo.address, siteConfig });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <VisitTracker />

      <ScrollToHash />
      {/* COMPONENT: header-nav (required) */}
      <SiteHeader
        overlay={isEnabled("hero", moduleStates) && heroSlides.length > 0}
        nav={filteredNav}
        businessName={business.name}
        cartEnabled={cartEnabled}
        membersEnabled={membersEnabled}
        themesEnabled={themesEnabled}
        footerEnabled={footerEnabled}
      />

      <main className="flex flex-col">
      {/* COMPONENT: hero (optional — toggled from Settings → Feature Config; content itself
          lives in Postgres, editable at /admin/hero). One slide = no carousel chrome, behaves
          exactly like the original single hero; two or more play as a sliding carousel — see
          components/HeroCarousel.js. */}
      {isEnabled("hero", moduleStates) && heroSlides.length > 0 && (
        <HeroCarousel slides={heroSlides} sectionMaxW={sectionMaxW} heightPx={heroSettings.height_px} />
      )}

      {/* Sidebar Layout's grid wrapper — everything from Stats through Send an Enquiry lives
          inside this one flex item (order: 0, between Hero at -1 and Footer at 999). When the
          aside isn't showing, both this and the inner div below render as `display: contents` —
          invisible to layout, so their children behave exactly as if they were direct children
          of <main>'s own flex column, identical to Default/Custom. Only when the aside actually
          renders does this become a real 2-column grid; grid column order follows JSX order
          (aside first for "left", main first for "right"), so no extra CSS ordering is needed
          beyond picking which side matches the grid-template-columns below. `grid-cols-1` is the
          explicit mobile-first base — below `lg:` this is a single stacked column (aside above
          or below main content, in JSX order) regardless of either child's own content width;
          leaving it unset once let a wide descendant (the gallery filmstrip) push this whole
          wrapper wider than the viewport on phones instead of stacking. Fill (isFillWidth) only
          affects this outer wrapper's own width/padding — individual sections inside the main
          column keep their own max-w-6xl centering regardless, so body text never actually runs
          edge-to-edge even when the sidebar area itself does. */}
      <div
        style={{ order: 0 }}
        className={
          showAside
            ? `grid w-full grid-cols-1 gap-x-10 ${
                isFillWidth ? "" : "mx-auto max-w-[1980px] px-6"
              } ${
                homeLayout.asidePosition === "left"
                  ? "lg:grid-cols-[280px_1fr]"
                  : "lg:grid-cols-[1fr_280px]"
              }`
            : "contents"
        }
      >
      {homeLayout.asidePosition === "left" && asideNode}

      <div className={showAside ? "flex min-w-0 flex-col" : "contents"}>

      {/* COMPONENT: stats (optional — live from Postgres, editable at /admin/stats) — a dark
          "credentials" band rather than plain numbers on the page background, the standard
          professional-services trope for exactly this content. Colors stay theme-derived
          (color-mix off var(--primary)/var(--accent)) so it still follows whichever of the 8
          color themes and light/dark mode is active. */}
      {statsEnabled && statItems.length > 0 && (
        <section className="py-14" style={{ order: sectionOrder.stats }}>
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <div
              className="grid grid-cols-2 divide-white/15 overflow-hidden rounded-xl sm:grid-cols-4 sm:divide-x"
              style={{
                background: "color-mix(in oklab, var(--primary) 80%, black)",
                borderTop: "3px solid var(--accent)",
              }}
            >
              {statItems.map((stat) => (
                <div key={stat.id} className="px-4 py-8 text-center">
                  <p className="font-mono text-3xl font-medium text-white [font-variant-numeric:tabular-nums]">
                    <CountUp value={stat.value} />
                  </p>
                  <p className="mt-2 text-xs font-medium tracking-wide text-white/70 uppercase">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: trusted-by (optional — live from Postgres, editable at /admin/partners;
          only status "Active" partners shown) */}
      {partnersEnabled && partnerItems.length > 0 && (
        <section
          id="partners"
          className="border-b border-border bg-surface-alt py-16"
          style={{ order: sectionOrder.trustedBy }}
        >
          <div className={`mx-auto ${sectionMaxW} px-6 text-center`}>
            <p className="text-gradient-brand text-lg font-bold sm:text-xl">{partners.heading}</p>
            {/* 3-column grid from `sm:` up (order controlled by `display_order`, admin-set);
                one full-width card per row below that, on mobile. */}
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {partnerItems.map((partner) => {
                // Optional action link (admin-set, any internal path/anchor or external URL) —
                // renders the whole card as an <a> instead of a <div> only when set, so a
                // partner with no link stays a plain, non-interactive card.
                const CardTag = partner.link_url ? "a" : "div";
                const cardProps = partner.link_url
                  ? {
                      href: partner.link_url,
                      ...(partner.link_url.startsWith("http")
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {}),
                    }
                  : {};
                return (
                  <CardTag
                    key={partner.id}
                    {...cardProps}
                    data-reveal="" className="glass-surface shine flex w-full flex-col items-center justify-center gap-4 rounded-2xl p-3 text-center transition-transform duration-300 hover:-translate-y-1"
                  >
                    {/* A logo fills its card and stands for the name, which stays as the image's
                        text for screen readers. Without one, show the initial and name. */}
                    {partner.logo ? (
                      <div className="w-full rounded-xl bg-white">
                        {/* Admin-editable image source — plain <img>, same reasoning as
                            products/blog/reviews. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={partner.logo}
                          alt={partner.name}
                          className="aspect-[2/1] w-full object-contain"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="btn-glossy flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-primary-foreground">
                          {partner.name.charAt(0)}
                        </div>
                        <p className="text-lg font-semibold text-foreground">{partner.name}</p>
                      </>
                    )}
                    {partner.description && <p className="px-3 pb-3 text-sm text-muted">{partner.description}</p>}
                  </CardTag>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: how-it-works (optional — live from Postgres, editable at /admin/how-it-works) */}
      {isEnabled("howItWorks", moduleStates) && howItWorksSteps.length > 0 && (
        <section
          id="how-it-works"
          className={`mx-auto ${sectionMaxW} px-6 py-20`}
          style={{ order: sectionOrder.howItWorks }}
        >
          <h2 data-reveal="" className="text-center text-3xl font-bold">{howItWorks.heading}</h2>
          <p className="mt-2 text-center text-muted">{howItWorks.subheading}</p>

          <div className="relative mt-10 grid gap-8 sm:grid-cols-3">
            {/* connecting line between step badges, echoing the 1-2-3 flow the numbers used to
                carry on their own — hidden on mobile where the steps stack vertically instead */}
            <div className="absolute top-7 right-[16.5%] left-[16.5%] hidden h-0.5 bg-gradient-to-r from-primary via-accent to-primary sm:block" />
            {howItWorksSteps.map((step, index) => {
              const StepIcon =
                HOW_IT_WORKS_ICONS[step.icon]?.Icon || [IconUserPlus, IconUsers, IconSparkles][index % 3];
              return (
                <div key={step.id} data-reveal="" className="glass-surface shine relative rounded-2xl p-6 text-center">
                  <span className="btn-glossy mx-auto flex h-14 w-14 items-center justify-center rounded-full text-primary-foreground">
                    <StepIcon size={26} />
                  </span>
                  <h3 className="mt-4 font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-muted">{step.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* COMPONENT: products (optional — toggled from Settings → Feature Config; content
          itself lives in Postgres, editable at /admin/products) */}
      {productsEnabled && (
      <section
        id="products"
        className={`mx-auto ${sectionMaxW} px-6 py-20`}
        style={{ order: sectionOrder.products }}
      >
        <h2 className="text-3xl font-bold">{products.heading}</h2>
        <p className="mt-2 text-muted">{products.subheading}</p>

        {productCategories.length > 0 && (
          <div className="mt-6">
            <CategoryFilter categories={productCategories} selected={selectedCategory} />
          </div>
        )}

        {productItems.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted">No products in this category.</p>
        ) : (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {productItems.map((product) => (
              <a
                key={product.id}
                href={`/products/${product.id}`}
                target="_blank"
                rel="noopener noreferrer"
                data-reveal="" className="overflow-hidden rounded-xl glass-surface shine shadow-sm transition hover:shadow-md"
              >
                <div className="relative aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
                  {product.image && (
                    // Admin-editable image source (path or arbitrary external URL) — a plain
                    // <img> avoids next/image's hostname allowlist, which would hard-crash the
                    // page for any URL from a domain not preconfigured in next.config.mjs.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-semibold">{product.name}</h3>
                  <p className="mt-1 text-sm text-muted">{product.description}</p>
                  <p className="mt-3 font-bold">{product.price}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
      )}

      {/* COMPONENT: plans (optional — static, not admin-editable. Only meaningful for Swap
          Web Suite's own marketing site; a deployed client site has no reason to show its own
          Basic/Plus/Premium tiers to its visitors, so this should be `null` in config/site.js
          for every client deployment — see lib/planFeatures.js for the shared tier data. */}
      {plans && (
        <section
          id="plans"
          className="bg-surface-alt py-20"
          style={{ order: sectionOrder.plans }}
        >
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <h2 data-reveal="" className="text-center text-3xl font-bold">{plans.heading}</h2>
            <p className="mt-2 text-center text-muted">{plans.subheading}</p>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {TIERS.map((tier) => (
                <div
                  key={tier.key}
                  className={`relative rounded-2xl border p-8 ${
                    tier.popular
                      ? "border-primary shadow-lg"
                      : "border-border shadow-sm"
                  }`}
                >
                  {tier.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                      Most popular
                    </span>
                  )}
                  <h3 className="text-xl font-bold">{tier.label}</h3>
                  <p className="mt-1 text-sm text-muted">{tier.blurb}</p>

                  <div className="mt-5">
                    <p className="text-3xl font-extrabold">
                      {tier.setupPrice}
                      <span className="text-sm font-normal text-muted"> setup</span>
                    </p>
                    <p className="text-sm text-muted">{tier.monthlyPrice} / month</p>
                  </div>

                  <ul className="mt-6 space-y-2 text-sm">
                    {tier.highlights.map((item) =>
                      item.endsWith(":") ? (
                        <li key={item} className="pt-1 font-semibold text-foreground">
                          {item}
                        </li>
                      ) : (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-0.5 text-green-600 dark:text-green-400">
                            &#10003;
                          </span>
                          <span className="text-foreground">{item}</span>
                        </li>
                      )
                    )}
                  </ul>

                  <a
                    href={
                      isEnabled("enquiryForm", moduleStates)
                        ? "#enquiry"
                        : contactInfo.enabled
                          ? "#contact-info"
                          : "#plans"
                    }
                    className={`mt-8 block rounded-full py-3 text-center text-sm font-semibold ${
                      tier.popular
                        ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                        : "border border-border text-foreground hover:bg-surface-alt"
                    }`}
                  >
                    Get my free quote
                  </a>
                </div>
              ))}
            </div>

            <p className="mt-8 text-center">
              <a
                href="/compare-plans"
                className="text-sm font-medium text-accent hover:underline"
              >
                Explore full features comparison &rarr;
              </a>
            </p>
          </div>
        </section>
      )}

      {/* COMPONENT: portfolio (optional — live from Postgres, editable at /admin/portfolio) */}
      {isEnabled("portfolio", moduleStates) && portfolioItems.length > 0 && (
        <section
          id="portfolio"
          className="bg-surface-alt py-20"
          style={{ order: sectionOrder.portfolio }}
        >
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <h2 className="text-3xl font-bold">{portfolio.heading}</h2>
            <p className="mt-2 text-muted">{portfolio.subheading}</p>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {portfolioItems.map((item) => (
                <figure
                  key={item.id}
                  data-reveal="" className="overflow-hidden rounded-xl glass-surface shine shadow-sm"
                >
                  <div className="relative aspect-square overflow-hidden bg-gray-200 dark:bg-gray-800">
                    {/* Admin-editable image source (Blob URL or local path) — plain <img>
                        avoids next/image's hostname allowlist. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.name || ""}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  {item.name && (
                    <figcaption className="p-3 text-sm font-medium text-foreground">
                      {item.name}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: gallery (optional — live from Postgres, editable at /admin/gallery; the 10
          most recent photos show here as an auto-sliding filmstrip, the full set lives at
          /gallery as a masonry collage) */}
      {isEnabled("gallery", moduleStates) && recentPhotos.length > 0 && (
        <section
          id="gallery"
          // w-full + min-w-0 + overflow-x-hidden here, all explicit, work around a known Safari/
          // WebKit bug (confirmed live — the section-only overflow-x-hidden fix alone did NOT
          // work on a real iPhone in Safari or Chrome-iOS, both WebKit): a block left to its
          // default `width: auto` — even one that's already 100% in every normal browser — can
          // have WebKit compute that "auto" from an `overflow: auto` descendant's oversized
          // CONTENT (the auto-sliding filmstrip's marquee track, several thousand px wide and
          // CSS-animated) instead of properly containing it, so the section itself ends up wider
          // than the viewport — silently pushing the subheading text and "View full gallery"
          // link off-screen to the right, since overflow-x-hidden alone only clips content
          // *within* an already-correctly-sized box, not a box that's wrong-sized to begin with.
          // An explicit width forces WebKit off that broken auto-sizing path.
          className={`mx-auto ${sectionMaxW} w-full min-w-0 overflow-x-hidden px-6 py-20`}
          style={{ order: sectionOrder.gallery }}
        >
          <h2 className="text-3xl font-bold break-words">{gallery.heading}</h2>
          <p className="mt-2 text-muted break-words">{gallery.subheading}</p>

          <GalleryGrid photos={recentPhotos} layout="slider" />

          <div className="mt-10 text-center">
            <a
              href="/gallery"
              className="rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-surface-alt"
            >
              View full gallery
            </a>
          </div>
        </section>
      )}

      {/* COMPONENT: reviews (optional — live from Postgres, editable at /admin/reviews). Both
          this and the testimonials block below it are skipped here together when Sidebar Layout
          has Reviews feeding the aside instead — same "reviews" section/order value covers both,
          so they move (or don't) as one unit, same as they always have. */}
      {!(isSidebarLayout && homeLayout.asideContent?.includes("reviews")) &&
        isEnabled("reviews", moduleStates) &&
        reviewItems.length > 0 && (
        <section
          id="reviews"
          className={`mx-auto ${sectionMaxW} px-6 py-20`}
          style={{ order: sectionOrder.reviews }}
        >
          <h2 data-reveal="" className="text-center text-3xl font-bold">{reviews.heading}</h2>
          <div className="mt-10 flex flex-wrap justify-center gap-6">
            {reviewItems.map((platform) => (
              <a
                key={platform.id}
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                data-reveal="" className="flex w-full max-w-xs flex-1 flex-col items-center rounded-xl glass-surface shine p-6 text-center transition hover:shadow-md sm:w-72 sm:flex-none"
              >
                {platform.logo ? (
                  // Admin-editable image source — plain <img>, same reasoning as products/blog.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={platform.logo} alt={platform.name} className="h-8 w-auto" />
                ) : (
                  <div className="h-8 w-24 rounded bg-gray-200 dark:bg-gray-800" title={platform.name} />
                )}
                <p className="mt-4 text-2xl font-bold">{platform.rating} / 5</p>
                <p className="mt-1 text-sm text-muted">
                  {platform.name} &middot; {platform.count}
                </p>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* COMPONENT: testimonials (optional — customer-submitted, admin-moderated; shown
          alongside third-party ratings when Reviews is enabled) */}
      {!(isSidebarLayout && homeLayout.asideContent?.includes("reviews")) &&
        isEnabled("reviews", moduleStates) && (
        <section
          className={`mx-auto ${sectionMaxW} px-6 pb-20`}
          style={{ order: sectionOrder.reviews }}
        >
          {testimonialStats.count > 0 && (
            <p className="mb-6 text-center text-sm text-muted">
              <span className="font-semibold text-foreground">
                {testimonialStats.average.toFixed(1)} / 5
              </span>{" "}
              average from {testimonialStats.count} customer review
              {testimonialStats.count === 1 ? "" : "s"}
            </p>
          )}
          {testimonials.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-3">
              {testimonials.map((t) => (
                <div key={t.id} data-reveal="" className="rounded-xl glass-surface shine p-6">
                  <p className="text-yellow-500" aria-label={`${t.rating} out of 5 stars`}>
                    {"★".repeat(t.rating)}
                    <span className="text-gray-300 dark:text-gray-600">
                      {"★".repeat(5 - t.rating)}
                    </span>
                  </p>
                  <p className="mt-3 text-sm text-foreground">&ldquo;{t.body}&rdquo;</p>
                  <p className="mt-4 text-sm font-semibold text-muted">— {t.author_name}</p>
                </div>
              ))}
            </div>
          )}
          <p className="mt-8 text-center">
            <a href="/leave-a-review" className="text-sm font-medium text-accent hover:underline">
              Leave us a review &rarr;
            </a>
          </p>
        </section>
      )}

      {/* COMPONENT: endorsements (optional — quotes from named people, /admin/endorsements) */}
      {endorsementItems.length > 0 && (
        <section
          id="testimonials"
          className="bg-surface-alt py-20"
          style={{ order: sectionOrder.endorsements }}
        >
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <h2 data-reveal="" className="text-center text-3xl font-bold">{sectionHeadings.endorsements.heading}</h2>
            {sectionHeadings.endorsements.subheading && (
              <p className="mt-2 text-center text-muted">{sectionHeadings.endorsements.subheading}</p>
            )}
            <div className="mt-10 flex flex-wrap justify-center gap-6">
              {endorsementItems.map((item) => (
                <figure
                  key={item.id}
                  data-reveal=""
                  className="glass-surface flex w-full flex-col rounded-2xl p-8 md:w-[calc(50%-0.75rem)]"
                >
                  <blockquote className="flex-1 leading-relaxed text-foreground">&ldquo;{item.quote}&rdquo;</blockquote>
                  <figcaption className="mt-6 flex items-center gap-4">
                    {item.photo && (
                      // Admin-editable image source — plain <img>, same reasoning as products/blog.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.photo} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover" />
                    )}
                    <span>
                      <span className="block text-lg font-semibold">{item.name}</span>
                      {item.job_title && <span className="block text-sm font-medium">{item.job_title}</span>}
                      {item.organisation && <span className="block text-sm text-muted">{item.organisation}</span>}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: bangladesh (optional — map, text and photos, /admin/bangladesh) */}
      {bangladeshInfo?.body && (
        <section id="bangladesh" className="py-20" style={{ order: sectionOrder.bangladesh }}>
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <div className="grid items-center gap-10 md:grid-cols-2">
              <div data-reveal="" className={bangladeshInfo.map_image ? "" : "md:col-span-2 text-center"}>
                <h2 className="text-3xl font-bold">{bangladeshInfo.heading}</h2>
                <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-muted">{bangladeshInfo.body}</p>
              </div>
              {bangladeshInfo.map_image && (
                // Admin-editable image source — plain <img>, same reasoning as products/blog.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={bangladeshInfo.map_image}
                  alt="Map of Bangladesh in the colours of its flag"
                  className="mx-auto h-[28rem] w-full object-contain"
                />
              )}
            </div>
            {bangladeshInfo.photos.length > 0 && (
              <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {bangladeshInfo.photos.map((photo) => (
                  <div key={photo} data-reveal="" className="overflow-hidden rounded-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} alt="Bangladesh" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* COMPONENT: recent-posts (optional — latest 3 blog posts, only shown if Blog is enabled).
          Skipped here when Sidebar Layout has Blog feeding the aside instead. */}
      {!(isSidebarLayout && homeLayout.asideContent?.includes("blog")) &&
        isEnabled("blog", moduleStates) &&
        recentPosts.length > 0 && (
        <section
          id="recent-posts"
          className="bg-surface-alt py-20"
          style={{ order: sectionOrder.blog }}
        >
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <h2 className="text-3xl font-bold">{blog.heading}</h2>
            <p className="mt-2 text-muted">{blog.subheading}</p>

            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              {recentPosts.map((post) => (
                <a
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  data-reveal="" className="overflow-hidden rounded-xl glass-surface shine bg-background shadow-sm transition hover:shadow-md"
                >
                  <div className="relative aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
                    {post.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.image}
                        alt={post.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-muted">
                      {new Date(post.published_date).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold">{post.title}</h3>
                    <p className="mt-1 text-sm text-muted">{post.excerpt}</p>
                  </div>
                </a>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/blog"
                className="rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-surface-alt"
              >
                View all posts
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: news-events (optional — latest 3 news/event items, live from Postgres,
          editable at /admin/news-events). Skipped here when Sidebar Layout has it feeding the
          aside instead (see activeAside/showAside above) — not rendered in both places at once. */}
      {!(isSidebarLayout && homeLayout.asideContent?.includes("newsEvents")) &&
        isEnabled("newsEvents", moduleStates) &&
        recentNewsEvents.length > 0 && (
        <section id="news-events" className="py-20" style={{ order: sectionOrder.newsEvents }}>
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <h2 className="text-3xl font-bold">{newsEvents.heading}</h2>
            <p className="mt-2 text-muted">{newsEvents.subheading}</p>

            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              {recentNewsEvents.map((item) => (
                <a
                  key={item.slug}
                  href={`/news-events/${item.slug}`}
                  data-reveal="" className="overflow-hidden rounded-xl glass-surface shine shadow-sm transition hover:shadow-md"
                >
                  <div className="relative aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
                    {item.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${
                          item.type === "Event"
                            ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400"
                            : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
                        }`}
                      >
                        {item.type}
                      </span>
                      <span>
                        {new Date(item.published_date).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm text-muted">{item.summary}</p>
                  </div>
                </a>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/news-events"
                className="rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-surface-alt"
              >
                View all news &amp; events
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: about (optional — toggled from Settings → Feature Config; content itself
          lives in Postgres, editable at /admin/about). Rendering (three layouts depending on
          image_position, including the hero-style "behind the text" full-bleed background) is
          shared with vision-mission/history below via components/ImageTextSection.js — see that
          file for why each layout looks the way it does. */}
      {isEnabled("about", moduleStates) && (
        <ImageTextSection
          id="about"
          data={aboutInfo}
          sectionStyle={{ order: sectionOrder.about }}
          maxW={sectionMaxW}
        />
      )}

      {/* COMPONENT: vision-mission (optional, off by default — toggled from Settings → Feature
          Config; content lives in Postgres, editable at /admin/vision-mission). Only renders
          once an admin has written a body — a client who switches the module on before filling
          it in gets nothing rather than an empty heading. */}
      {isEnabled("visionMission", moduleStates) && visionMissionInfo?.body && (
        <ImageTextSection
          id="vision-mission"
          data={visionMissionInfo}
          sectionStyle={{ order: sectionOrder.visionMission }}
          maxW={sectionMaxW}
        />
      )}

      {/* COMPONENT: history (optional, off by default — same reasoning as vision-mission
          directly above; editable at /admin/history) */}
      {isEnabled("history", moduleStates) && historyInfo?.body && (
        <ImageTextSection
          id="history"
          data={historyInfo}
          sectionStyle={{ order: sectionOrder.history }}
          maxW={sectionMaxW}
        />
      )}

      {/* COMPONENT: team (optional — live from Postgres, editable at /admin/team and
          /admin/team-members; only active members from teams/members with "Show on home"
          enabled are shown here, grouped by team — the full roster lives at /team) */}
      {isEnabled("team", moduleStates) && teamGroups.length > 0 && (
        <section id="team" className="bg-surface-alt py-20" style={{ order: sectionOrder.team }}>
          <div className={`mx-auto ${sectionMaxW} px-6`}>
            <h2 data-reveal="" className="text-center text-3xl font-bold">{team.heading}</h2>
            {team.subheading && (
              <p className="mt-2 text-center text-muted">{team.subheading}</p>
            )}

            <div className="mt-10 space-y-12">
              {teamGroups.map((group) => (
                <div key={group.id}>
                  <h3 className="flex items-center justify-center gap-2.5 text-xl font-bold text-foreground sm:text-2xl">
                    <span className="h-2 w-2 rounded-full bg-accent" />
                    {group.name}
                  </h3>
                  <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {group.members.map((member) => (
                      <div
                        key={member.id}
                        data-reveal="" className="glass-surface shine rounded-2xl p-6 text-center transition-transform duration-300 hover:-translate-y-1"
                      >
                        {member.photo ? (
                          <img
                            src={member.photo}
                            alt=""
                            className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-primary/20"
                          />
                        ) : (
                          <div className="btn-glossy mx-auto flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold text-primary-foreground">
                            {nameInitial(member.name)}
                          </div>
                        )}
                        <p className="mt-4 font-semibold text-foreground">{member.name}</p>
                        {member.title && (
                          <p className="mt-2 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                            {member.title}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 text-center">
              <a
                href="/team"
                className="rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-surface-alt"
              >
                View full team
              </a>
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: certifications (optional — live from Postgres, editable at
          /admin/certifications) */}
      {isEnabled("certifications", moduleStates) && certificationItems.length > 0 && (
        <section
          id="certifications"
          className="bg-surface-alt py-16"
          style={{ order: sectionOrder.certifications }}
        >
          <div className={`mx-auto ${sectionMaxW} px-6 text-center`}>
            <p className="text-sm font-medium text-muted">{certifications.heading}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-10">
              {certificationItems.map((cert) =>
                cert.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={cert.id}
                    src={cert.image}
                    alt={cert.name}
                    title={cert.name}
                    className="h-16 w-16 rounded-full border border-border object-contain p-1"
                  />
                ) : (
                  <div
                    key={cert.id}
                    className="h-16 w-16 rounded-full bg-gray-200 dark:bg-gray-800"
                    title={cert.name}
                  />
                )
              )}
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: map (optional — live-queries Google Maps with contactInfo.address, the
          same admin-editable value shown in the Contact Us section below, rather than a
          second independent address that could drift out of sync with it) */}
      {isEnabled("map", moduleStates) && contactInfo.address && (
        <section
          className={`mx-auto ${sectionMaxW} px-6 py-20`}
          style={{ order: sectionOrder.map }}
        >
          <h2 data-reveal="" className="text-center text-3xl font-bold">{map.heading}</h2>
          <p className="mt-2 text-center text-muted">{contactInfo.address}</p>
          <div data-reveal="" className="mt-10 aspect-16/6 w-full overflow-hidden rounded-xl glass-surface shine">
            <iframe
              title="Business location map"
              className="h-full w-full grayscale"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps?q=${encodeURIComponent(contactInfo.address)}&output=embed`}
            />
          </div>
        </section>
      )}

      {/* COMPONENT: contact-info (optional — admin-editable at /admin/contact, singleton with an enable/disable toggle) */}
      {contactInfo?.enabled && (
        <section
          id="contact-info"
          className="bg-surface-alt py-20"
          style={{ order: sectionOrder.contactInfo }}
        >
          <div className="mx-auto max-w-2xl px-6 text-center">
            <h2 className="text-3xl font-bold">{contactInfo.heading}</h2>
            {contactInfo.subheading && (
              <p className="mt-2 text-muted">{contactInfo.subheading}</p>
            )}

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {parseOffices(contactInfo.offices).map((office) => (
                <div
                  key={office.name || office.address}
                  data-reveal="" className="glass-surface shine flex flex-col items-center gap-2 rounded-xl p-5 text-sm"
                >
                  <span className="btn-glossy flex h-10 w-10 items-center justify-center rounded-full text-primary-foreground">
                    <IconMapPin size={18} />
                  </span>
                  {office.name && <span className="font-semibold text-foreground">{office.name}</span>}
                  <span className="text-foreground">{office.address}</span>
                </div>
              ))}
              {contactInfo.address && parseOffices(contactInfo.offices).length === 0 && (
                <div data-reveal="" className="glass-surface shine flex flex-col items-center gap-2 rounded-xl p-5 text-sm">
                  <span className="btn-glossy flex h-10 w-10 items-center justify-center rounded-full text-primary-foreground">
                    <IconMapPin size={18} />
                  </span>
                  <span className="text-foreground">{contactInfo.address}</span>
                </div>
              )}
              {contactInfo.phone && (
                <div data-reveal="" className="glass-surface shine flex flex-col items-center gap-2 rounded-xl p-5 text-sm">
                  <span className="btn-glossy flex h-10 w-10 items-center justify-center rounded-full text-primary-foreground">
                    <IconPhone size={18} />
                  </span>
                  <a href={`tel:${contactInfo.phone}`} className="text-foreground hover:underline">
                    {contactInfo.phone}
                  </a>
                </div>
              )}
              {contactInfo.email && (
                <div data-reveal="" className="glass-surface shine flex flex-col items-center gap-2 rounded-xl p-5 text-sm">
                  <span className="btn-glossy flex h-10 w-10 items-center justify-center rounded-full text-primary-foreground">
                    <IconMail size={18} />
                  </span>
                  <a
                    href={`mailto:${contactInfo.email}`}
                    className="text-foreground hover:underline"
                  >
                    {contactInfo.email}
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* COMPONENT: enquiry-form (optional — submits to /api/enquiries, viewable at /admin/enquiries) */}
      {isEnabled("enquiryForm", moduleStates) && (
        <section
          id="enquiry"
          className="bg-surface-alt py-20"
          style={{ order: sectionOrder.enquiryForm }}
        >
          <div className="mx-auto max-w-xl px-6">
            <h2 data-reveal="" className="text-center text-3xl font-bold">{enquiryForm.heading}</h2>
            <p className="mt-2 text-center text-muted">{enquiryForm.subheading}</p>

            {/* EnquiryForm's own top-level <form> already carries mt-10 for its gap from the
                subheading above — omitted here to avoid doubling that spacing inside the card. */}
            <div className="glass-surface rounded-2xl p-6 sm:p-8">
              <EnquiryForm businessName={business.name} privacyHref={publishedLegalPages.some((p) => p.slug === "privacy-policy") ? "/privacy-policy" : business.privacy_url} />
            </div>
          </div>
        </section>
      )}

      </div>

      {homeLayout.asidePosition === "right" && asideNode}
      </div>

      {/* COMPONENT: contact-footer (optional — toggled from Settings → Feature Config). */}
      {footerEnabled && <SiteFooter style={{ order: 999 }} />}
      </main>

      {/* COMPONENT: floating-whatsapp-button (optional — tied to the same "footer" toggle as
          the footer's own WhatsApp CTA, since Feature Config's "Footer" entry is labeled as
          covering both WhatsApp CTAs, not just the footer's own button) */}
      {footerEnabled && <FloatingWhatsApp />}

      {/* Back-to-top button — stacked above the WhatsApp button, appears after scrolling down. */}
      <BackToTopButton />

      {/* COMPONENT: cookie-consent (required if analytics tracking is enabled) */}
      <CookieConsent
        message={siteText.cookie_message}
        acceptLabel={siteText.cookie_accept_label}
        declineLabel={siteText.cookie_decline_label}
      />
    </div>
  );
}
