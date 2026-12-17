const platformExamples = {
  "Food & beverage": [
    { name: "DoorDash", logo: "doordash", region: "International", monthlyCost: 2150, url: "https://www.doordash.com" },
    { name: "Uber Eats", logo: "ubereats", region: "International", monthlyCost: 2300, url: "https://www.ubereats.com" },
    { name: "Zomato", logo: "zomato", region: "Indian", monthlyCost: 2450, url: "https://www.zomato.com" },
    { name: "Swiggy", logo: "swiggy", region: "Indian", monthlyCost: 2250, url: "https://www.swiggy.com" },
    { name: "EatSure", logo: "eatsure", region: "Indian", monthlyCost: 1950, url: "https://www.eatsure.com" }
  ],

  "Clothing & fashion": [
    { name: "H&M", logo: "hm", region: "International", monthlyCost: 1850, url: "https://www.hm.com" },
    { name: "Zara", logo: "zara", region: "International", monthlyCost: 1900, url: "https://www.zara.com" },
    { name: "Myntra", logo: "myntra", region: "Indian", monthlyCost: 2200, url: "https://www.myntra.com" },
    { name: "AJIO", logo: "ajio", region: "Indian", monthlyCost: 2050, url: "https://www.ajio.com" },
    { name: "Fabindia", logo: "fabindia", region: "Indian", monthlyCost: 1650, url: "https://www.fabindia.com" }
  ],

  "Teaching & education": [
    { name: "Coursera", logo: "coursera", region: "International", monthlyCost: 2600, url: "https://www.coursera.org" },
    { name: "Udemy", logo: "udemy", region: "International", monthlyCost: 2350, url: "https://www.udemy.com" },
    { name: "Physics Wallah", logo: "pw", region: "Indian", monthlyCost: 2450, url: "https://www.pw.live" },
    { name: "Unacademy", logo: "unacademy", region: "Indian", monthlyCost: 2550, url: "https://unacademy.com" },
    { name: "BYJU'S", logo: "byjus", region: "Indian", monthlyCost: 2700, url: "https://byjus.com" }
  ],

  "Health & wellness": [
    { name: "Fitbit", logo: "fitbit", region: "International", monthlyCost: 2200, url: "https://www.fitbit.com" },
    { name: "WebMD", logo: "webmd", region: "International", monthlyCost: 1350, url: "https://www.webmd.com" },
    { name: "Practo", logo: "practo", region: "Indian", monthlyCost: 2050, url: "https://www.practo.com" },
    { name: "Tata 1mg", logo: "tata", region: "Indian", monthlyCost: 2400, url: "https://www.1mg.com" },
    { name: "HealthifyMe", logo: "healthifyme", region: "Indian", monthlyCost: 1950, url: "https://www.healthifyme.com" }
  ],

  "Retail & e-commerce": [
    { name: "Amazon", logo: "amazon", region: "International", monthlyCost: 3200, url: "https://www.amazon.in" },
    { name: "eBay", logo: "ebay", region: "International", monthlyCost: 2650, url: "https://www.ebay.com" },
    { name: "Flipkart", logo: "flipkart", region: "Indian", monthlyCost: 2950, url: "https://www.flipkart.com" },
    { name: "Meesho", logo: "meesho", region: "Indian", monthlyCost: 2300, url: "https://www.meesho.com" },
    { name: "JioMart", logo: "jiomart", region: "Indian", monthlyCost: 2500, url: "https://www.jiomart.com" }
  ],

  "Travel & hospitality": [
    { name: "Airbnb", logo: "airbnb", region: "International", monthlyCost: 2850, url: "https://www.airbnb.co.in" },
    { name: "Booking.com", logo: "booking", region: "International", monthlyCost: 2900, url: "https://www.booking.com" },
    { name: "MakeMyTrip", logo: "makemytrip", region: "Indian", monthlyCost: 2700, url: "https://www.makemytrip.com" },
    { name: "Yatra", logo: "yatra", region: "Indian", monthlyCost: 2350, url: "https://www.yatra.com" },
    { name: "IRCTC", logo: "irctc", region: "Indian", monthlyCost: 2750, url: "https://www.irctc.co.in" }
  ],

  "Professional services": [
    { name: "Deloitte", logo: "deloitte", region: "International", monthlyCost: 1450, url: "https://www.deloitte.com" },
    { name: "Accenture", logo: "accenture", region: "International", monthlyCost: 1550, url: "https://www.accenture.com" },
    { name: "TCS", logo: "tcs", region: "Indian", monthlyCost: 1600, url: "https://www.tcs.com" },
    { name: "Infosys", logo: "infosys", region: "Indian", monthlyCost: 1500, url: "https://www.infosys.com" },
    { name: "Wipro", logo: "wipro", region: "Indian", monthlyCost: 1400, url: "https://www.wipro.com" }
  ],

  "Home & local services": [
    { name: "Taskrabbit", logo: "taskrabbit", region: "International", monthlyCost: 2100, url: "https://www.taskrabbit.com" },
    { name: "Angi", logo: "angi", region: "International", monthlyCost: 1950, url: "https://www.angi.com" },
    { name: "Urban Company", logo: "urbancompany", region: "Indian", monthlyCost: 2400, url: "https://www.urbancompany.com" },
    { name: "NoBroker", logo: "nobroker", region: "Indian", monthlyCost: 2250, url: "https://www.nobroker.in" },
    { name: "Sulekha", logo: "sulekha", region: "Indian", monthlyCost: 1800, url: "https://www.sulekha.com" }
  ],

  "Arts & media": [
    { name: "Spotify", logo: "spotify", region: "International", monthlyCost: 3500, url: "https://www.spotify.com" },
    { name: "YouTube", logo: "youtube", region: "International", monthlyCost: 3800, url: "https://www.youtube.com" },
    { name: "JioSaavn", logo: "jiosaavn", region: "Indian", monthlyCost: 3150, url: "https://www.jiosaavn.com" },
    { name: "Gaana", logo: "gaana", region: "Indian", monthlyCost: 2950, url: "https://gaana.com" },
    { name: "BookMyShow", logo: "bookmyshow", region: "Indian", monthlyCost: 2300, url: "https://in.bookmyshow.com" }
  ],

  "Community & nonprofit": [
    { name: "GoFundMe", logo: "gofundme", region: "International", monthlyCost: 1900, url: "https://www.gofundme.com" },
    { name: "Kickstarter", logo: "kickstarter", region: "International", monthlyCost: 2100, url: "https://www.kickstarter.com" },
    { name: "Give.do", logo: "give", region: "Indian", monthlyCost: 1650, url: "https://www.give.do" },
    { name: "Ketto", logo: "ketto", region: "Indian", monthlyCost: 1850, url: "https://www.ketto.org" },
    { name: "Milaap", logo: "milaap", region: "Indian", monthlyCost: 1750, url: "https://milaap.org" }
  ],

  "Technology": [
    { name: "GitHub", logo: "github", region: "International", monthlyCost: 3100, url: "https://github.com" },
    { name: "Microsoft Azure", logo: "azure", region: "International", monthlyCost: 3400, url: "https://azure.microsoft.com" },
    { name: "Zoho", logo: "zoho", region: "Indian", monthlyCost: 2500, url: "https://www.zoho.com" },
    { name: "Freshworks", logo: "freshworks", region: "Indian-origin", monthlyCost: 2650, url: "https://www.freshworks.com" },
    { name: "BrowserStack", logo: "browserstack", region: "Indian-origin", monthlyCost: 3300, url: "https://www.browserstack.com" }
  ],

  "Other": [
    { name: "Craigslist", logo: "craigslist", region: "International", monthlyCost: 1500, url: "https://www.craigslist.org" },
    { name: "Reddit", logo: "reddit", region: "International", monthlyCost: 2800, url: "https://www.reddit.com" },
    { name: "OLX India", logo: "olx", region: "Indian market", monthlyCost: 2250, url: "https://www.olx.in" },
    { name: "IndiaMART", logo: "indiamart", region: "Indian", monthlyCost: 2100, url: "https://www.indiamart.com" },
    { name: "Justdial", logo: "justdial", region: "Indian", monthlyCost: 1950, url: "https://www.justdial.com" }
  ]
};

// Generate a logo URL from the Simple Icons CDN.
function getCompanyLogoUrl(logoSlug) {
  return `https://cdn.simpleicons.org/${encodeURIComponent(logoSlug)}`;
}

// Create a fallback mark when the company logo cannot load.
function createLogoFallback(companyName) {
  const fallback = document.createElement("span");
  fallback.className = "brand-mark";
  fallback.textContent = companyName
    .split(/\s+/)
    .map(word => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return fallback;
}

// Create a company logo element with a fallback.
function createCompanyLogo(company) {
  const image = document.createElement("img");
  image.className = "company-logo";
  image.src = getCompanyLogoUrl(company.logo);
  image.alt = `${company.name} logo`;
  image.loading = "lazy";
  image.referrerPolicy = "no-referrer";

  image.addEventListener("error", function () {
    image.replaceWith(createLogoFallback(company.name));
  }, { once: true });

  return image;
}

// Render the company examples into the selected category container.
function renderCompanyExamples(category, container) {
  if (!container) {
    console.error("Company examples container was not found.");
    return;
  }

  const companies = platformExamples[category];

  if (!companies) {
    container.replaceChildren();
    console.error(`No company examples found for category: ${category}`);
    return;
  }

  const fragment = document.createDocumentFragment();

  companies.forEach(company => {
    const card = document.createElement("div");
    card.className = "company-card";

    const logoContainer = document.createElement("div");
    logoContainer.className = "company-logo-container";
    logoContainer.appendChild(createCompanyLogo(company));

    const name = document.createElement("h3");
    name.className = "company-name";
    name.textContent = company.name;

    const region = document.createElement("p");
    region.className = "company-region";
    region.textContent = company.region;

    const cost = document.createElement("p");
    cost.className = "company-cost";
    cost.textContent = `₹${Number(company.monthlyCost).toLocaleString('en-IN')}/mo`;

    const subLink = document.createElement("a");
    subLink.className = "company-subscription-link";
    subLink.href = company.url;
    subLink.target = "_blank";
    subLink.rel = "noopener noreferrer";
    subLink.textContent = company.url;
    subLink.style.display = "block";
    subLink.style.marginTop = "8px";
    subLink.style.fontSize = "12px";
    subLink.style.color = "#10b981";
    subLink.style.textDecoration = "underline";

    card.append(logoContainer, name, region, cost, subLink);
    fragment.appendChild(card);
  });

  container.replaceChildren(fragment);
}

// Find the category selector and company examples container.
document.addEventListener("DOMContentLoaded", function () {
  const categorySelect = document.getElementById("category");
  const examplesContainer =
    document.getElementById("platformExamples") ||
    document.getElementById("companyExamples") ||
    document.querySelector(".platform-examples");

  if (categorySelect && examplesContainer) {
    categorySelect.addEventListener("change", function () {
      renderCompanyExamples(categorySelect.value, examplesContainer);
    });

    if (categorySelect.value) {
      renderCompanyExamples(categorySelect.value, examplesContainer);
    }
  }
});